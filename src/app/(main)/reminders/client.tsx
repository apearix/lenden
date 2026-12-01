"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Footer from "../../../components/common/Footer";
import Icon from "../../../components/common/Icon";
import MobilePageHeader from "../../../components/common/MobilePageHeader";
import { useLanguage } from "../../../components/common/LanguageProvider";
import { formatDate } from "../../../lib/ledger";
import { formatRupees } from "../../../lib/people";
import {
  addReminder,
  deleteReminder,
  fetchReminders,
  getCachedReminders,
  REMINDER_EVENT,
  toggleReminder,
  type ReminderItem,
} from "../../../lib/reminders";

function getTodayDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export default function RemindersClient() {
  const { t } = useLanguage();
  const [reminders, setReminders] = useState<ReminderItem[]>(getCachedReminders);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(getTodayDate);
  const [dueTime, setDueTime] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const sync = () => setReminders(getCachedReminders());
    window.addEventListener(REMINDER_EVENT, sync);
    void fetchReminders()
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load reminders."))
      .finally(() => setLoading(false));
    return () => window.removeEventListener(REMINDER_EVENT, sync);
  }, []);

  const today = useMemo(() => getTodayDate(), []);

  const sortedReminders = useMemo(() => {
    return [...reminders].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return `${a.dueDate} ${a.dueTime || "23:59"}`.localeCompare(`${b.dueDate} ${b.dueTime || "23:59"}`);
    });
  }, [reminders]);

  async function handleAddReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError(t("Enter a reminder title."));
      return;
    }
    if (!dueDate) {
      setError(t("Choose a reminder date."));
      return;
    }

    const parsedAmount = amount ? Number(amount) : undefined;
    if (amount && (!Number.isFinite(parsedAmount) || (parsedAmount ?? 0) <= 0)) {
      setError(t("Enter a valid amount."));
      return;
    }

    setSaving(true);
    setError("");
    try {
      await addReminder({
        title: cleanTitle,
        amount: parsedAmount,
        dueDate,
        dueTime: dueTime || undefined,
        note,
      });
      setTitle("");
      setAmount("");
      setDueDate(getTodayDate());
      setDueTime("");
      setNote("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save reminder.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f8f5] p-0 min-[701px]:bg-[radial-gradient(#cbded2_0.8px,transparent_0.8px)] min-[701px]:[background-size:19px_19px] min-[701px]:px-5 min-[701px]:py-0">
      <div className="mx-auto flex h-dvh w-full min-h-0 flex-col overflow-hidden bg-white min-[701px]:w-[min(100%,1120px)] min-[701px]:min-h-[760px] min-[701px]:rounded-[20px] min-[701px]:border min-[701px]:border-[#d6e4da] min-[701px]:shadow-[0_16px_48px_#164c3020]">
        <MobilePageHeader title="Reminders" backHref="/profile" action={<Icon name="back" size={25} />} />
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[104px] pt-[74px] min-[701px]:px-[38px] min-[701px]:pb-[72px] min-[701px]:pt-[84px]">
          <form
            className="grid gap-3 rounded-[16px] border border-[#dcebe0] bg-[#f7fcf8] p-4 shadow-[0_4px_14px_rgba(22,76,48,0.05)]"
            onSubmit={handleAddReminder}
          >
            <div className="flex items-center justify-between">
              <h2 className="m-0 text-[15px] font-bold text-[#17231d]">{t("Add reminder")}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e4f6eb] px-2.5 py-1 text-[11px] font-semibold text-[#087354]">
                <Icon name="bell" size={13} /> {t("Instant notification")}
              </span>
            </div>

            <label className="grid gap-1 text-[12px] font-semibold text-[#293a30]">
              <span>{t("Reminder title")} <span className="text-[#c0393b]">*</span></span>
              <input
                className="h-[42px] w-full rounded-[9px] border border-[#d7e0da] bg-white px-3 text-sm outline-none focus:border-[#57b987] focus:shadow-[0_0_0_3px_#dff3e6]"
                maxLength={80}
                onChange={(event) => { setTitle(event.target.value); setError(""); }}
                placeholder="e.g. Collect payment from Rahul"
                required
                value={title}
              />
            </label>

            <label className="grid gap-1 text-[12px] font-semibold text-[#293a30]">
              <span>{t("Amount")} <span className="font-normal text-[var(--muted)]">({t("optional")})</span></span>
              <span className="flex h-[42px] items-center overflow-hidden rounded-[9px] border border-[#d7e0da] bg-white px-3 text-[#08714f] focus-within:border-[#57b987] focus-within:shadow-[0_0_0_3px_#dff3e6]">
                <span>₹</span>
                <input
                  className="min-w-0 flex-1 border-0 bg-transparent px-2 text-sm text-[var(--foreground)] outline-none"
                  min="1"
                  onChange={(event) => { setAmount(event.target.value); setError(""); }}
                  placeholder="0"
                  step="1"
                  type="number"
                  value={amount}
                />
              </span>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-[12px] font-semibold text-[#293a30]">
                <span>{t("Date")} <span className="text-[#c0393b]">*</span></span>
                <input
                  className="h-[42px] w-full rounded-[9px] border border-[#d7e0da] bg-white px-3 text-sm outline-none focus:border-[#57b987] focus:shadow-[0_0_0_3px_#dff3e6]"
                  onChange={(event) => { setDueDate(event.target.value); setError(""); }}
                  required
                  type="date"
                  value={dueDate}
                />
              </label>

              <label className="grid gap-1 text-[12px] font-semibold text-[#293a30]">
                <span>{t("Time")} <span className="font-normal text-[var(--muted)]">({t("optional")})</span></span>
                <input
                  className="h-[42px] w-full rounded-[9px] border border-[#d7e0da] bg-white px-3 text-sm outline-none focus:border-[#57b987] focus:shadow-[0_0_0_3px_#dff3e6]"
                  onChange={(event) => setDueTime(event.target.value)}
                  type="time"
                  value={dueTime}
                />
              </label>
            </div>

            <label className="grid gap-1 text-[12px] font-semibold text-[#293a30]">
              <span>{t("Note")} <span className="font-normal text-[var(--muted)]">({t("optional")})</span></span>
              <input
                className="h-[42px] w-full rounded-[9px] border border-[#d7e0da] bg-white px-3 text-sm outline-none focus:border-[#57b987] focus:shadow-[0_0_0_3px_#dff3e6]"
                maxLength={100}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Add a short note"
                value={note}
              />
            </label>

            {error && <p className="m-0 text-xs text-[var(--red-700)]" role="alert">{error}</p>}

            <button
              aria-busy={saving}
              className="mt-1 flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border-0 bg-[linear-gradient(110deg,#0b8159,#08734f)] px-4 text-sm font-bold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-80"
              disabled={saving}
              type="submit"
            >
              {saving ? (
                <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                <Icon name="plus" size={18} />
              )}
              {saving ? "Saving..." : t("Add reminder")}
            </button>
          </form>

          <section className="mt-5" aria-label="Saved reminders">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="m-0 text-[15px] font-bold text-[#17231d]">{t("Your reminders")}</h2>
              {reminders.length > 0 && (
                <span className="text-xs font-semibold text-[var(--muted)]">{reminders.length}</span>
              )}
            </div>

            {loading ? (
              <p className="py-8 text-center text-sm text-[var(--muted)]">Loading reminders...</p>
            ) : sortedReminders.length > 0 ? (
              <div className="space-y-2.5">
                {sortedReminders.map((item) => {
                  const statusLabel = item.completed
                    ? t("Done")
                    : item.dueDate < today
                      ? t("Due")
                      : item.dueDate === today
                        ? t("Today")
                        : t("Upcoming");
                  const statusClass = item.completed
                    ? "bg-[#edf2ee] text-[#5c6b63]"
                    : item.dueDate < today
                      ? "bg-[#fff0f0] text-[var(--red-700)]"
                      : "bg-[#e4f6eb] text-[#087354]";

                  return (
                    <div
                      className={`flex items-start gap-3 rounded-[14px] border border-[#e0e7e3] bg-white p-3.5 transition ${item.completed ? "opacity-65" : ""}`}
                      key={item.id}
                    >
                      <button
                        aria-label={item.completed ? "Mark reminder pending" : "Mark reminder done"}
                        className={`mt-0.5 grid size-6 flex-none place-items-center rounded-full border transition ${item.completed ? "border-[#087354] bg-[#087354] text-white" : "border-[#b9c9bf] bg-white text-transparent hover:border-[#087354]"}`}
                        onClick={() => void toggleReminder(item.id, item.completed).catch(() => undefined)}
                        type="button"
                      >
                        <Icon name="check" size={14} />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className={`text-[14px] font-bold text-[#17231d] ${item.completed ? "line-through" : ""}`}>
                            {item.title}
                          </strong>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusClass}`}>
                            {statusLabel}
                          </span>
                        </div>
                        <p className="m-0 mt-1 text-[12px] text-[#56635c]">
                          {formatDate(item.dueDate)}
                          {item.dueTime ? ` · ${item.dueTime}` : ""}
                          {item.amount ? ` · ${formatRupees(item.amount)}` : ""}
                        </p>
                        {item.note && <p className="m-0 mt-1 text-[11px] text-[var(--muted)]">{item.note}</p>}
                      </div>

                      <button
                        aria-label="Delete reminder"
                        className="grid size-8 flex-none place-items-center rounded-lg border-0 bg-transparent text-[#85928b] transition hover:bg-[#fff2f2] hover:text-[#c0393b]"
                        onClick={() => void deleteReminder(item.id).catch(() => undefined)}
                        type="button"
                      >
                        <Icon name="trash" size={17} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid min-h-[200px] place-content-center justify-items-center gap-2.5 rounded-[16px] border border-dashed border-[#d6e4da] px-5 text-center">
                <span className="grid size-[62px] place-items-center rounded-full border border-[#ccebd8] bg-[#e5f8eb] text-[#087354]">
                  <Icon name="clock" size={30} strokeWidth={1.7} />
                </span>
                <div>
                  <p className="m-0 text-[15px] font-extrabold text-[#20342a]">{t("No reminders yet")}</p>
                  <p className="m-0 mt-1 max-w-[260px] text-[12px] leading-[1.45] text-[#718078]">
                    {t("Add a reminder above to get notified on time.")}
                  </p>
                </div>
              </div>
            )}
          </section>
        </main>
      </div>
      <Footer active="Profile" />
    </div>
  );
}
