"use client";

import { useEffect } from "react";

/** Sets the marker that shows the "Admin" shortcut in the site header (also for older sign-ins). */
export function AdminMarker() {
  useEffect(() => {
    document.cookie = `daygem_admin_ui=1; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${location.protocol === "https:" ? "; Secure" : ""}`;
  }, []);
  return null;
}
