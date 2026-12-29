"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type HanziWriter from "hanzi-writer";
import { charDataLoader, loadHanziWriter, writerColors } from "@/lib/hanziWriter";
import { cx } from "@/lib/utils";

/** full = trace over the shape, flash = shape shows briefly, none = from memory */
export type Guide = "full" | "flash" | "none";

export interface PadHandle {
  /** Show the outline now. The result then counts as helped. */
  help: () => void;
  /** Stop writing and play the correct strokes. */
  showAnswer: () => void;
}

interface Props {
  char: string;
  size: number;
  guide: Guide;
  /** Play the strokes once before the learner writes. */
  demo?: boolean;
  /** Always light paper (inside the night scene) instead of the theme colours. */
  paper?: boolean;
  onMistake?: (total: number) => void;
  onDone: (r: { mistakes: number; helped: boolean }) => void;
  onLoadError?: () => void;
}

const PAPER_COLORS = { strokeColor: "#1b1410", radicalColor: null, outlineColor: "#e2d3b5", highlightColor: "#c8372d", drawingColor: "#1b1410" };
const FLASH_MS = 1400;
/** After this many misses on one stroke the stroke is shown. */
const HINT_AFTER = 3;

/** A practice-paper square to write one character on, checked stroke by stroke. */
export const CharPad = forwardRef<PadHandle, Props>(function CharPad({ char, size, guide, demo, paper, onMistake, onDone, onLoadError }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const helped = useRef(false);
  const over = useRef(false);
  const cb = useRef({ onMistake, onDone, onLoadError });
  cb.current = { onMistake, onDone, onLoadError };
  const [failed, setFailed] = useState(false);
  const [watching, setWatching] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let live = true;
    let timer = 0;
    el.innerHTML = "";
    helped.current = false;
    over.current = false;
    setFailed(false);
    setWatching(!!demo);
    loadHanziWriter().then(async (HW) => {
      if (!live) return;
      const w = HW.create(el, char, {
        width: size,
        height: size,
        padding: Math.round(size / 22),
        showCharacter: false,
        showOutline: guide !== "none" || !!demo,
        showHintAfterMisses: guide === "full" ? 1 : HINT_AFTER,
        highlightOnComplete: true,
        drawingWidth: Math.round(size / 12),
        strokeAnimationSpeed: 1.2,
        delayBetweenStrokes: 200,
        ...(paper ? PAPER_COLORS : writerColors()),
        charDataLoader,
        onLoadCharDataError: () => {
          if (!live) return;
          setFailed(true);
          cb.current.onLoadError?.();
        },
      });
      writer.current = w;
      if (demo) {
        await w.animateCharacter();
        if (!live || over.current) return;
        await w.hideCharacter({ duration: 200 });
        if (!live || over.current) return;
        setWatching(false);
      }
      if (guide === "flash") timer = window.setTimeout(() => live && !helped.current && void w.hideOutline(), FLASH_MS);
      void w.quiz({
        onMistake: (s) => {
          if (s.mistakesOnStroke >= HINT_AFTER) helped.current = true;
          cb.current.onMistake?.(s.totalMistakes);
        },
        onComplete: ({ totalMistakes }) => {
          if (!live) return;
          over.current = true;
          cb.current.onDone({ mistakes: totalMistakes, helped: helped.current });
        },
      });
    });
    return () => {
      live = false;
      window.clearTimeout(timer);
      writer.current?.cancelQuiz();
      writer.current = null;
    };
  }, [char, size, guide, demo, paper]);

  useImperativeHandle(ref, () => ({
    help: () => {
      if (over.current) return;
      helped.current = true;
      void writer.current?.showOutline();
    },
    showAnswer: () => {
      if (over.current) return;
      over.current = true;
      setWatching(false);
      writer.current?.cancelQuiz();
      void writer.current?.animateCharacter();
    },
  }));

  return (
    <div className="mizige relative rounded-lg" style={{ width: size, height: size, touchAction: "none", ...(paper ? { backgroundColor: "#f7ecd6" } : {}) }}>
      <div ref={box} className={cx("absolute inset-0", watching && "pointer-events-none")} />
      {failed && (
        <div className={cx("absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-sm", paper ? "text-[#5b4636]" : "text-ink-soft")}>
          <span className="font-hanserif text-7xl" lang="zh-CN">
            {char}
          </span>
          โหลดลำดับขีดไม่ได้ ต่ออินเทอร์เน็ตแล้วลองใหม่
        </div>
      )}
    </div>
  );
});
