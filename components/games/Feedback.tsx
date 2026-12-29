"use client";

import type { ReactNode } from "react";
import { cx } from "@/lib/utils";
import { Icon } from "../icons";

/** Bottom feedback panel shown after each answer. */
export function Feedback({ correct, title, children, onNext, nextLabel = "ต่อไป" }: { correct: boolean; title?: string; children?: ReactNode; onNext: () => void; nextLabel?: string }) {
  return (
    <div role="status" className={cx("pb-safe animate-rise fixed inset-x-0 bottom-0 z-30 max-h-[70dvh] overflow-y-auto border-t-2", correct ? "border-jade bg-jade-tint" : "border-bad bg-bad-tint")}>
      <div className="mx-auto max-w-lg px-4 pb-4 pt-3">
        <p className={cx("flex items-center gap-2 text-lg font-bold", correct ? "text-jade" : "text-bad")}>
          <Icon name={correct ? "check" : "x"} size={22} strokeWidth={3} />
          {title ?? (correct ? "ถูกต้อง!" : "ยังไม่ถูก")}
        </p>
        {children && <div className="mt-1 text-ink">{children}</div>}
        <button autoFocus onClick={onNext} className={cx("btn mt-3 w-full text-paper", correct ? "bg-jade" : "bg-bad")}>
          {nextLabel}
        </button>
      </div>
    </div>
  );
}
