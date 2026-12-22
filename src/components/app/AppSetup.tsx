"use client";

import { useEffect } from "react";
import { carryOverHistory } from "@/platform/carry-over";
import { listenForInstall } from "@/platform/install";
import { refreshReminder } from "@/platform/reminders";

// Browsers offer installing right after load, sometimes before React has started the page.
listenForInstall();

/** Home screen app and daily reminder: the parts that must run on every page. Shows nothing. */
export function AppSetup() {
  useEffect(() => {
    void carryOverHistory();
    void refreshReminder();
  }, []);
  return null;
}
