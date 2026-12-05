"use client";

import { useEffect, useRef, useState } from "react";
import type HanziWriter from "hanzi-writer";
import { charDataLoader, loadHanziWriter, writerColors } from "@/lib/hanziWriter";
import { Icon } from "./icons";

/** Animated stroke order for one character. */
export function StrokeChar({ char, size = 120 }: { char: string; size?: number }) {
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
      writer.current.animateCharacter();
    });
    return () => {
      cancelled = true;
      writer.current = null;
    };
  }, [char, size]);

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="tianzige relative rounded-xl border border-line bg-surface"
        style={{ width: size, height: size }}
        onClick={() => writer.current?.animateCharacter()}
      >
        <div ref={box} className="absolute inset-0" />
        {failed && (
          <span className="absolute inset-0 flex items-center justify-center font-hanserif text-ink" style={{ fontSize: size * 0.7 }}>
            {char}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => writer.current?.animateCharacter()}
        className="flex items-center gap-1 text-xs font-medium text-ink-soft"
        disabled={failed}
      >
        <Icon name="refresh" size={13} /> {failed ? "ต้องต่ออินเทอร์เน็ต" : "เล่นซ้ำ"}
      </button>
    </div>
  );
}
