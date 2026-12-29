"use client";

import { useEffect, useRef } from "react";

const MARK = "learniiGuard";

/**
 * While `active`, the phone's back button calls `onBack` instead of leaving the page.
 * Return true from `onBack` to stay guarded (for example when the learner chooses to keep playing).
 */
export function useBackGuard(active: boolean, onBack: () => boolean | void) {
  const cb = useRef(onBack);
  cb.current = onBack;

  useEffect(() => {
    if (!active) return;
    const id = `${Date.now()}-${Math.random()}`;
    const push = () => window.history.pushState({ ...window.history.state, [MARK]: id }, "");
    let gone = false;
    // Deferred so React's double-run of effects in development doesn't add and drop an entry at once.
    const timer = setTimeout(push, 0);
    const onPop = () => {
      if (window.history.state?.[MARK] === id) return;
      if (cb.current() === true) push();
      else gone = true;
    };
    window.addEventListener("popstate", onPop);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("popstate", onPop);
      // Closed with a button: drop our extra history entry, unless a link already moved on.
      if (!gone && window.history.state?.[MARK] === id) window.history.back();
    };
  }, [active]);
}
