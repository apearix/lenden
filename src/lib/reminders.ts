export type ReminderItem = {
  id: string;
  title: string;
  personId?: string;
  personName?: string;
  amount?: number;
  dueDate: string;
  dueTime?: string;
  note?: string;
  completed: boolean;
  notifiedDue?: boolean;
  createdAt: string;
};

export type AppNotification = {
  id: string;
  reminderId?: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
};

const REMINDERS_KEY = "lenden_reminders";
const NOTIFICATIONS_KEY = "lenden_notifications";
export const REMINDER_EVENT = "lenden:reminders-updated";
export const NOTIFICATION_EVENT = "lenden:notifications-updated";
export const NEW_NOTIFICATION_EVENT = "lenden:new-notification";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function makeId(prefix: string) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getReminders(): ReminderItem[] {
  if (typeof window === "undefined") return [];
  return safeParse<ReminderItem[]>(localStorage.getItem(REMINDERS_KEY), []);
}

function saveReminders(items: ReminderItem[]) {
  localStorage.setItem(REMINDERS_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(REMINDER_EVENT));
}

export function getNotifications(): AppNotification[] {
  if (typeof window === "undefined") return [];
  return safeParse<AppNotification[]>(localStorage.getItem(NOTIFICATIONS_KEY), []);
}

function saveNotifications(items: AppNotification[]) {
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(NOTIFICATION_EVENT));
}

export function getUnreadNotificationCount(): number {
  return getNotifications().filter((item) => !item.read).length;
}

export async function triggerBrowserNotification(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  try {
    let permission = Notification.permission;
    if (permission === "default") {
      permission = await Notification.requestPermission();
    }
    if (permission === "granted") {
      new Notification(title, { body, icon: "/images/splash-logo.png" });
    }
  } catch {
    // Ignore browser notification errors in restricted contexts.
  }
}

export function pushNotification(input: { reminderId?: string; title: string; message: string; notifyBrowser?: boolean }): AppNotification {
  const entry: AppNotification = {
    id: makeId("notif"),
    reminderId: input.reminderId,
    title: input.title,
    message: input.message,
    createdAt: new Date().toISOString(),
    read: false,
  };
  const next = [entry, ...getNotifications()].slice(0, 50);
  saveNotifications(next);
  window.dispatchEvent(new CustomEvent(NEW_NOTIFICATION_EVENT, { detail: entry }));
  if (input.notifyBrowser) {
    void triggerBrowserNotification(entry.title, entry.message);
  }
  return entry;
}

function formatReminderSchedule(dueDate: string, dueTime?: string) {
  const dateLabel = new Date(`${dueDate}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return dueTime ? `${dateLabel} at ${dueTime}` : dateLabel;
}

export function addReminder(input: {
  title: string;
  personId?: string;
  personName?: string;
  amount?: number;
  dueDate: string;
  dueTime?: string;
  note?: string;
}): { reminder: ReminderItem; notification: AppNotification } {
  const reminder: ReminderItem = {
    id: makeId("rem"),
    title: input.title.trim(),
    personId: input.personId || undefined,
    personName: input.personName || undefined,
    amount: input.amount && input.amount > 0 ? input.amount : undefined,
    dueDate: input.dueDate,
    dueTime: input.dueTime || undefined,
    note: input.note?.trim() || undefined,
    completed: false,
    notifiedDue: false,
    createdAt: new Date().toISOString(),
  };
  saveReminders([reminder, ...getReminders()]);

  const parts = [reminder.title];
  if (reminder.personName) parts.push(`(${reminder.personName})`);
  if (reminder.amount) parts.push(`₹${reminder.amount.toLocaleString("en-IN")}`);
  const schedule = formatReminderSchedule(reminder.dueDate, reminder.dueTime);

  const notification = pushNotification({
    reminderId: reminder.id,
    title: "Reminder added",
    message: `${parts.join(" ")} · ${schedule}`,
    notifyBrowser: true,
  });

  return { reminder, notification };
}

export function toggleReminder(id: string) {
  const next = getReminders().map((item) =>
    item.id === id ? { ...item, completed: !item.completed } : item
  );
  saveReminders(next);
}

export function deleteReminder(id: string) {
  saveReminders(getReminders().filter((item) => item.id !== id));
}

export function markNotificationRead(id: string) {
  saveNotifications(
    getNotifications().map((item) => (item.id === id ? { ...item, read: true } : item))
  );
}

export function markAllNotificationsRead() {
  saveNotifications(getNotifications().map((item) => ({ ...item, read: true })));
}

export function clearNotifications() {
  saveNotifications([]);
}

export function checkDueReminders(): AppNotification[] {
  if (typeof window === "undefined") return [];
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const items = getReminders();
  const newlyDue: AppNotification[] = [];
  let changed = false;

  const updated = items.map((item) => {
    if (item.completed || item.notifiedDue) return item;
    const targetTime = item.dueTime || "09:00";
    const dueDateTime = new Date(`${item.dueDate}T${targetTime}:00`);
    const isDue = item.dueDate < todayStr || (!Number.isNaN(dueDateTime.getTime()) && dueDateTime <= now);
    if (!isDue) return item;

    changed = true;
    const detail = [
      item.title,
      item.personName ? `(${item.personName})` : "",
      item.amount ? `₹${item.amount.toLocaleString("en-IN")}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const notif = pushNotification({
      reminderId: item.id,
      title: "Reminder due",
      message: `${detail} · ${formatReminderSchedule(item.dueDate, item.dueTime)}`,
      notifyBrowser: true,
    });
    newlyDue.push(notif);
    return { ...item, notifiedDue: true };
  });

  if (changed) saveReminders(updated);
  return newlyDue;
}
