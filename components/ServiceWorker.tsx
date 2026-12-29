"use client";

import { useEffect } from "react";
import { loadHanziWriter } from "@/lib/hanziWriter";

export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;
    const sw = navigator.serviceWorker;
    sw.register("/sw.js").catch(() => {
      /* offline mode unavailable — the app still works online */
    });
    // Once the worker controls the page, fetch what the writing games need offline.
    let done = false;
    const warm = () => {
      if (done || !sw.controller) return;
      done = true;
      setTimeout(() => {
        sw.controller?.postMessage("cache-strokes");
        void loadHanziWriter().catch(() => {});
      }, 1500);
    };
    warm();
    sw.addEventListener("controllerchange", warm);
    return () => sw.removeEventListener("controllerchange", warm);
  }, []);
  return null;
}
