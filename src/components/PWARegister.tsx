"use client";

import { useEffect } from "react";

/** Registers the service worker (production only) so the app is installable. */
export function PWARegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* non-fatal: the site still works without a service worker */
    });
  }, []);

  return null;
}
