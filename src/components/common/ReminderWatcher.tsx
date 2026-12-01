"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  checkDueReminders,
  fetchNotifications,
  NEW_NOTIFICATION_EVENT,
  syncFcmToken,
  type AppNotification,
} from "../../lib/reminders";
import Icon from "./Icon";

declare global {
  interface Window {
    __LENDEN_FCM_TOKEN__?: string;
    __LENDEN_FCM_PLATFORM__?: string;
    setLendenFcmToken?: (token: string, platform?: string) => void;
  }
}

export default function ReminderWatcher() {
  const [banner, setBanner] = useState<AppNotification | null>(null);

  useEffect(() => {
    let hideTimer: number | undefined;

    function showBanner(notif: AppNotification) {
      setBanner(notif);
      if (hideTimer) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setBanner(null), 5000);
    }

    function handleNewNotification(event: Event) {
      const detail = (event as CustomEvent<AppNotification>).detail;
      if (detail) showBanner(detail);
    }

    function registerToken(token: string | null | undefined, platform?: string) {
      if (!token) return;
      void syncFcmToken(token, platform).catch(() => undefined);
    }

    function handleFcmEvent(event: Event) {
      const detail = (event as CustomEvent<{ token?: string; platform?: string }>).detail;
      registerToken(detail?.token, detail?.platform);
    }

    window.setLendenFcmToken = (token: string, platform?: string) => {
      registerToken(token, platform);
    };

    const existingToken =
      window.__LENDEN_FCM_TOKEN__ || localStorage.getItem("lenden_fcm_token");
    const existingPlatform =
      window.__LENDEN_FCM_PLATFORM__ || localStorage.getItem("lenden_fcm_platform") || undefined;
    registerToken(existingToken, existingPlatform);

    window.addEventListener(NEW_NOTIFICATION_EVENT, handleNewNotification);
    window.addEventListener("lenden:fcm-token", handleFcmEvent);
    void fetchNotifications().catch(() => undefined);
    void checkDueReminders().catch(() => undefined);
    const interval = window.setInterval(() => {
      void checkDueReminders().catch(() => undefined);
    }, 30000);

    return () => {
      window.removeEventListener(NEW_NOTIFICATION_EVENT, handleNewNotification);
      window.removeEventListener("lenden:fcm-token", handleFcmEvent);
      window.clearInterval(interval);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, []);

  if (!banner) return null;

  return (
    <div
      className="fixed left-1/2 top-[72px] z-[20] flex w-[min(calc(100%-24px),460px)] -translate-x-1/2 items-start gap-3 rounded-[14px] border border-[#b5e3c9] bg-white p-3.5 shadow-[0_12px_32px_rgba(6,74,55,0.2)]"
      role="status"
      aria-live="polite"
    >
      <span className="grid size-9 flex-none place-items-center rounded-full bg-[#e4f6eb] text-[#087354]">
        <Icon name="bell" size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <strong className="block text-[13px] font-bold text-[#17231d]">{banner.title}</strong>
        <p className="m-0 mt-0.5 text-[12px] leading-[1.35] text-[#526158]">{banner.message}</p>
      </div>
      <div className="flex flex-none items-center gap-1">
        <Link
          className="rounded-lg bg-[#e4f6eb] px-2.5 py-1.5 text-[11px] font-bold text-[#075d43] hover:bg-[#d3f0de]"
          href="/notifications"
          onClick={() => setBanner(null)}
        >
          View
        </Link>
        <button
          aria-label="Dismiss notification"
          className="grid size-7 place-items-center rounded-lg border-0 bg-transparent text-[#6a7971] hover:bg-[#f0f4f1]"
          onClick={() => setBanner(null)}
          type="button"
        >
          <Icon name="close" size={15} />
        </button>
      </div>
    </div>
  );
}
