"use client";

import { useEffect, useRef, type MouseEvent } from "react";

const QUIET_MS = 500;

/**
 * For a screen that replaces a button the learner may still be tapping: put the returned handler
 * on `onClickCapture` and clicks are ignored until the screen has been visible for a moment.
 */
export function useTapGuard(active = true) {
  const openAt = useRef(Infinity);
  useEffect(() => {
    openAt.current = active ? performance.now() + QUIET_MS : 0;
  }, [active]);
  return (e: MouseEvent) => {
    if (!active || performance.now() >= openAt.current) return;
    e.preventDefault();
    e.stopPropagation();
  };
}
