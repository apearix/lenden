"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Footer from "../../../components/common/Footer";
import Icon from "../../../components/common/Icon";
import MobilePageHeader from "../../../components/common/MobilePageHeader";
import { useLanguage } from "../../../components/common/LanguageProvider";
import {
  clearNotifications,
  fetchNotifications,
  getCachedNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATION_EVENT,
  type AppNotification,
} from "../../../lib/reminders";

function formatNotifTime(iso: string) {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificationsPage() {
  const { t } = useLanguage();
  const [notifications, setNotifications] = useState<AppNotification[]>(getCachedNotifications);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sync = () => setNotifications(getCachedNotifications());
    window.addEventListener(NOTIFICATION_EVENT, sync);
    void fetchNotifications()
      .catch(() => undefined)
      .finally(() => setLoading(false));
    return () => window.removeEventListener(NOTIFICATION_EVENT, sync);
  }, []);

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <div className="min-h-screen bg-[#f4f8f5] p-0 min-[701px]:px-5 min-[701px]:py-0">
      <div className="mx-auto flex h-dvh w-full min-h-0 flex-col overflow-hidden bg-white min-[701px]:w-[min(100%,1120px)] min-[701px]:min-h-[760px] min-[701px]:rounded-[20px] min-[701px]:border min-[701px]:border-[#d6e4da]">
        <MobilePageHeader title="Notifications" backHref="/profile" action={<Icon name="back" size={25} />} />
        <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-[104px] pt-[78px] min-[701px]:px-[38px]">
          {loading && notifications.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--muted)]">Loading notifications...</p>
          ) : notifications.length > 0 ? (
            <section className="space-y-3" aria-label="Notifications">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="m-0 text-base font-bold text-[#17231d]">
                  {t("Notifications")} {unreadCount > 0 ? `(${unreadCount})` : ""}
                </h1>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      className="rounded-lg border border-[#cde6d4] bg-[#eef8f1] px-2.5 py-1 text-xs font-bold text-[#075d43] hover:bg-[#dff3e6]"
                      onClick={() => void markAllNotificationsRead().catch(() => undefined)}
                      type="button"
                    >
                      {t("Mark all read")}
                    </button>
                  )}
                  <button
                    className="rounded-lg border border-[#f1d6d6] bg-[#fff7f7] px-2.5 py-1 text-xs font-bold text-[#c0393b] hover:bg-[#ffeded]"
                    onClick={() => void clearNotifications().catch(() => undefined)}
                    type="button"
                  >
                    {t("Clear all")}
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {notifications.map((item) => (
                  <div
                    className={`flex items-start gap-3 rounded-[14px] border p-3.5 transition ${item.read ? "border-[#e4ebe6] bg-white" : "border-[#b5e3c9] bg-[#f3fbf6]"}`}
                    key={item.id}
                    onClick={() => {
                      if (!item.read) void markNotificationRead(item.id).catch(() => undefined);
                    }}
                  >
                    <span className={`grid size-9 flex-none place-items-center rounded-full ${item.read ? "bg-[#eef3ef] text-[#5c6b63]" : "bg-[#dff5e7] text-[#087354]"}`}>
                      <Icon name="bell" size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-[13px] font-bold text-[#17231d]">{item.title}</strong>
                        <span className="text-[10px] text-[var(--muted)]">{formatNotifTime(item.createdAt)}</span>
                      </div>
                      <p className="m-0 mt-1 text-[12px] leading-[1.4] text-[#526158]">{item.message}</p>
                      {item.reminderId && (
                        <Link className="mt-1.5 inline-block text-[11px] font-bold text-[#087354] underline" href="/reminders">
                          {t("View reminders")}
                        </Link>
                      )}
                    </div>
                    {!item.read && <span aria-label="Unread" className="mt-1.5 size-2 flex-none rounded-full bg-[#087354]" />}
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <>
              <section className="grid min-h-[360px] place-content-center justify-items-center gap-3 px-5 text-center" aria-label="Notifications">
                <span className="grid size-[82px] place-items-center rounded-full border border-[#ccebd8] bg-[#e5f8eb] text-[#087354] shadow-[0_8px_20px_#08735418]"><Icon name="bell" size={42} strokeWidth={1.7} /></span>
                <div><h1 className="m-0 text-[19px] font-extrabold text-[#20342a]">{t("No notifications yet")}</h1><p className="m-0 mt-1 max-w-[280px] text-[13px] leading-[1.5] text-[#718078]">{t("Reminders and account updates will appear here.")}</p></div>
              </section>
              <Link className="mx-auto flex min-h-[44px] max-w-[260px] items-center justify-center rounded-[10px] bg-[#e1f7e9] text-sm font-bold text-[#075d43]" href="/profile">{t("Back to profile")}</Link>
            </>
          )}
        </main>
      </div>
      <Footer active="Profile" />
    </div>
  );
}
