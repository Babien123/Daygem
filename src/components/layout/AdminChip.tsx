"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * A shortcut back to /admin, shown only in a browser that has signed in to the admin page. The
 * marker cookie only shows the link; the admin page itself still checks the real (HttpOnly) key.
 */
export function AdminChip({ className }: { className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(/(?:^|;\s*)daygem_admin_ui=1/.test(document.cookie)), []);
  if (!on) return null;
  return (
    <Link href="/admin" className={className} data-testid="admin-chip" title="Admin page">
      Admin
    </Link>
  );
}
