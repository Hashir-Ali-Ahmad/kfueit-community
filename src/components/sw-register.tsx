"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      process.env.NODE_ENV === "production"
    ) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          console.log(
            "[PWA] Service Worker registered successfully:",
            registration.scope
          );
        })
        .catch((error) => {
          console.error("[PWA] Service Worker registration failed:", error);
        });
    } else if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
      console.log("[PWA] Service Worker registration skipped in development mode");
    }
  }, []);

  return null;
}
