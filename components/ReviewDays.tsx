"use client";

import { daysUntil, useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import type { Word } from "@/lib/words";

const label = (days: number) => (days === 0 ? "ทบทวนวันนี้" : days === 1 ? "พรุ่งนี้" : `อีก ${days} วัน`);

/** Words sorted into the days they come back for review. */
export function ReviewDays({ words, missed, meanings }: { words: Word[]; missed?: Set<string>; meanings?: boolean }) {
  const { state } = useStore();
  const groups = new Map<number, Word[]>();
  for (const w of words) {
    const d = daysUntil(state.words[w.hanzi]?.due ?? 0);
    groups.set(d, [...(groups.get(d) ?? []), w]);
  }
  let k = 0;
  return (
    <div className="space-y-5">
      {Array.from(groups)
        .sort(([a], [b]) => a - b)
        .map(([days, list]) => (
          <section key={days}>
            <h2 className="border-b border-line pb-1 font-semibold">{label(days)}</h2>
            <ul className={meanings ? "divide-y divide-line" : "flex flex-wrap gap-x-4 gap-y-1 pt-2"}>
              {list.map((w) => (
                // The first few arrive one after another, the rest together with the sixth.
                <li key={w.hanzi} className={cx("settle", meanings && "flex items-center gap-4 py-2")} style={{ animationDelay: `${Math.min(k++, 5) * 40}ms` }}>
                  <span lang="zh-CN" className={cx("font-hanserif", meanings ? "min-w-[4.5rem] text-3xl" : "text-2xl")}>
                    {w.hanzi}
                  </span>
                  {meanings && (
                    <span className="min-w-0 flex-1">
                      {w.pinyin}
                      <span className="block text-sm text-ink-soft">{w.meaning}</span>
                    </span>
                  )}
                  {missed?.has(w.hanzi) && <span className="shrink-0 text-sm font-medium text-bad">พลาดไป</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}
