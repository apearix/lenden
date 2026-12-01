import { api, type ApiNotification, type ApiReminder } from "./api";

export type ReminderItem = ApiReminder;
export type AppNotification = ApiNotification;

export const REMINDER_EVENT = "lenden:reminders-updated";
export const NOTIFICATION_EVENT = "lenden:notifications-updated";
export const NEW_NOTIFICATION_EVENT = "lenden:new-notification";

let cachedReminders: ReminderItem[] = [];
let cachedNotifications: AppNotification[] = [];

export function getCachedReminders(): ReminderItem[] {
  return cachedReminders;
}

export function getCachedNotifications(): AppNotification[] {
  return cachedNotifications;
}

export function getUnreadNotificationCount(): number {
  return cachedNotifications.filter((item) => !item.read).length;
}

function setRemindersCache(items: ReminderItem[]) {
  cachedReminders = items;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(REMINDER_EVENT));
  }
}

function setNotificationsCache(items: AppNotification[]) {
  cachedNotifications = items;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(NOTIFICATION_EVENT));
  }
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

function emitNewNotification(notification: AppNotification) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(NEW_NOTIFICATION_EVENT, { detail: notification }));
  }
  void triggerBrowserNotification(notification.title, notification.message);
}

export async function fetchReminders(): Promise<ReminderItem[]> {
  const items = await api.reminders();
  setRemindersCache(items);
  return items;
}

export async function fetchNotifications(): Promise<AppNotification[]> {
  const items = await api.notifications();
  setNotificationsCache(items);
  return items;
}

export async function syncFcmToken(token: string, platform?: string): Promise<void> {
  const cleanToken = token.trim();
  if (!cleanToken) return;
  if (typeof window !== "undefined") {
    localStorage.setItem("lenden_fcm_token", cleanToken);
    if (platform) localStorage.setItem("lenden_fcm_platform", platform);
  }
  await api.registerDevice(cleanToken, platform);
}

export async function addReminder(input: {
  title: string;
  amount?: number;
  dueDate: string;
  dueTime?: string;
  note?: string;
}): Promise<{ reminder: ReminderItem; notification: AppNotification }> {
  const result = await api.createReminder({
    title: input.title.trim(),
    amount: input.amount && input.amount > 0 ? input.amount : undefined,
    dueDate: input.dueDate,
    dueTime: input.dueTime || undefined,
    note: input.note?.trim() || undefined,
    timezoneOffsetMinutes: -new Date().getTimezoneOffset(),
  });

  setRemindersCache([result.reminder, ...cachedReminders]);
  setNotificationsCache([result.notification, ...cachedNotifications].slice(0, 50));
  emitNewNotification(result.notification);

  return result;
}

export async function toggleReminder(id: string, completed: boolean): Promise<ReminderItem> {
  const updated = await api.updateReminder(id, { completed: !completed });
  setRemindersCache(cachedReminders.map((item) => (item.id === id ? updated : item)));
  return updated;
}

export async function deleteReminder(id: string): Promise<void> {
  await api.deleteReminder(id);
  setRemindersCache(cachedReminders.filter((item) => item.id !== id));
}

export async function markNotificationRead(id: string): Promise<void> {
  const updated = await api.markNotificationRead(id);
  setNotificationsCache(cachedNotifications.map((item) => (item.id === id ? updated : item)));
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.markAllNotificationsRead();
  setNotificationsCache(cachedNotifications.map((item) => ({ ...item, read: true })));
}

export async function clearNotifications(): Promise<void> {
  await api.clearNotifications();
  setNotificationsCache([]);
}

export async function checkDueReminders(): Promise<AppNotification[]> {
  if (typeof window === "undefined") return [];
  const now = new Date();
  const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const localTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const newlyDue = await api.checkDueReminders(localDate, localTime);
  if (newlyDue.length > 0) {
    const existingIds = new Set(cachedNotifications.map((item) => item.id));
    const uniqueNew = newlyDue.filter((item) => !existingIds.has(item.id));
    if (uniqueNew.length > 0) {
      setNotificationsCache([...uniqueNew, ...cachedNotifications].slice(0, 50));
      setRemindersCache(
        cachedReminders.map((item) =>
          newlyDue.some((notif) => notif.reminderId === item.id)
            ? { ...item, notifiedDue: true }
            : item
        )
      );
      for (const notif of uniqueNew) {
        emitNewNotification(notif);
      }
    }
  }
  return newlyDue;
}
