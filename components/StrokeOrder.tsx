"use client";

import { useEffect, useRef, useState } from "react";
import type HanziWriter from "hanzi-writer";
import { charDataLoader, loadHanziWriter, writerColors } from "@/lib/hanziWriter";
import { Icon } from "./icons";

/** Animated stroke order for one character. */
export function StrokeChar({ char, size = 120, autoPlay }: { char: string; size?: number; autoPlay?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const el = box.current;
    if (!el) return;
    el.innerHTML = "";
    setFailed(false);
    loadHanziWriter().then((HW) => {
      if (cancelled || !el) return;
      writer.current = HW.create(el, char, {
        width: size,
        height: size,
        padding: 6,
        showOutline: true,
        strokeAnimationSpeed: 1.2,
        delayBetweenStrokes: 180,
        ...writerColors(),
        charDataLoader,
        onLoadCharDataError: () => !cancelled && setFailed(true),
      });
      // Drawn by script, so the reduced-motion rule in globals.css can't stop it.
      if (autoPlay && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) writer.current.animateCharacter();
    });
    return () => {
      cancelled = true;
      writer.current = null;
    };
  }, [char, size, autoPlay]);

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="mizige relative rounded-lg"
        style={{ width: size, height: size }}
        onClick={() => writer.current?.animateCharacter()}
      >
        <div ref={box} className="absolute inset-0" />
        {failed && (
          <span lang="zh-CN" className="absolute inset-0 flex items-center justify-center font-hanserif text-ink" style={{ fontSize: size * 0.7 }}>
            {char}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => writer.current?.animateCharacter()}
        className="flex min-h-[44px] items-center gap-1 px-3 text-sm font-medium text-ink-soft"
        aria-label={`เล่นลำดับขีดของ ${char}`}
        disabled={failed}
      >
        <Icon name="play" size={14} /> {failed ? "ต้องต่ออินเทอร์เน็ต" : "ดูลำดับขีด"}
      </button>
    </div>
  );
}
