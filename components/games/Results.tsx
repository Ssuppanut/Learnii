"use client";

import Link from "next/link";
import type { GameMeta } from "@/lib/games";
import { LESSONS_PER_DAY, nextLesson } from "@/lib/lessons";
import { useStore } from "@/lib/store";
import { weekDays } from "@/lib/state";
import { useTapGuard } from "@/lib/useTapGuard";
import { Icon } from "../icons";
import { ReviewDays } from "../ReviewDays";
import { WordRow } from "../WordRow";
import { WordSheet } from "../WordSheet";
import { useState } from "react";
import type { Word } from "@/lib/words";
import type { GameResult } from "./types";

export function Results({ game, result, record, review, onAgain, onSetup }: { game: GameMeta; result: GameResult; record: boolean; /** Today's review: afterwards the next step is a lesson, not another round. `left` = words this game can still ask today. */ review?: { left: number }; onAgain: () => void; onSetup: () => void }) {
  const { state, today, todayXp, streak, toggleNotebook, inNotebook } = useStore();
  const [open, setOpen] = useState<Word | null>(null);
  const ignoreEarlyTaps = useTapGuard();
  const pct = result.total ? Math.round((result.correct / result.total) * 100) : 0;
  const praise = pct >= 90 ? { zh: "太棒了！", th: "ยอดเยี่ยม!" } : pct >= 70 ? { zh: "很好！", th: "ดีมาก!" } : pct >= 40 ? { zh: "加油！", th: "สู้ ๆ นะ!" } : { zh: "再试试！", th: "ลองอีกครั้ง!" };
  const unsaved = result.wrong.filter((w) => !inNotebook(w.hanzi));

  const lesson = nextLesson(state);
  const learnMore = lesson && (state.dayLessons[today] ?? 0) < LESSONS_PER_DAY;

  return (
    <div onClickCapture={ignoreEarlyTaps} className="flex min-h-dvh flex-col px-4 pb-8 pt-10">
      <div className="text-center">
        <p className="font-hanserif text-5xl font-bold text-brand" lang="zh-CN">
          {praise.zh}
        </p>
        <h1 className="mt-2 text-2xl font-bold">{praise.th}</h1>
        <p className="mt-1 text-ink-soft">{game.title}</p>
      </div>

      <dl className="mt-8 flex items-end justify-center gap-8 text-center">
        <div className="flex flex-col-reverse">
          <dt className="text-xs text-ink-soft">ถูก {pct}%</dt>
          <dd className="text-4xl font-bold">
            {result.correct}
            <span className="text-xl text-ink-soft">/{result.total}</span>
          </dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt className="text-xs text-ink-soft">XP · วันนี้ {todayXp}</dt>
          <dd className="text-xl font-bold text-gold">+{result.xp}</dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt className="text-xs text-ink-soft">{streak >= 2 ? "วันที่ฝึกต่อเนื่อง" : "วันที่ฝึกสัปดาห์นี้"}</dt>
          <dd className="text-xl font-bold">{streak >= 2 ? streak : weekDays(today).filter((d) => d in state.dayXp).length}</dd>
        </div>
      </dl>
      {result.note && <p className="mt-3 text-center text-sm text-ink-soft">{result.note}</p>}
      {record && (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-gold">
          <Icon name="trophy" size={16} /> สถิติใหม่ คะแนน {result.score}
        </p>
      )}

      {result.wrong.length > 0 && (
        <section className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h2 className="font-semibold">คำที่ควรทบทวน ({result.wrong.length})</h2>
              <p className="text-xs text-ink-soft">อยู่ในรายการทบทวนแล้ว จะกลับมาภายในพรุ่งนี้</p>
            </div>
            {unsaved.length > 0 && (
              <button onClick={() => unsaved.forEach((w) => toggleNotebook(w.hanzi))} className="flex min-h-[44px] shrink-0 items-center gap-1 text-sm font-medium text-brand">
                <Icon name="plus" size={16} /> เก็บลงสมุดคำ
              </button>
            )}
          </div>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {result.wrong.map((w) => (
              <WordRow key={w.hanzi} word={w} onOpen={setOpen} />
            ))}
          </ul>
        </section>
      )}

      {result.words && (
        <section className="mt-6">
          <h2 className="mb-2 font-bold">คำเหล่านี้จะกลับมาเมื่อไร</h2>
          <ReviewDays words={result.words} />
        </section>
      )}

      <div className="mt-auto grid gap-2 pt-8">
        {review ? (
          <>
            <Link href={learnMore ? `/lesson?id=${lesson.n}` : "/"} className="btn-primary py-4 text-lg">
              {learnMore ? `เรียนบทที่ ${lesson.n} ต่อ` : "ไปหน้าหลัก"}
            </Link>
            <div className="grid auto-cols-fr grid-flow-col gap-2">
              {review.left > 0 && (
                <button onClick={onAgain} className="btn-ghost">
                  ทบทวนอีก {Math.min(review.left, 10)} คำ
                </button>
              )}
              {learnMore ? (
                <Link href="/" className="btn-ghost">
                  ไปหน้าหลัก
                </Link>
              ) : (
                <Link href="/games" className="btn-ghost">
                  เกมอื่น
                </Link>
              )}
            </div>
          </>
        ) : (
          <>
        <button onClick={onAgain} className="btn-primary py-4 text-lg">
          <Icon name="refresh" /> เล่นอีกครั้ง
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={onSetup} className="btn-ghost">
            เปลี่ยนชุดคำ
          </button>
          <Link href="/games" className="btn-ghost">
            เกมอื่น
          </Link>
        </div>
          </>
        )}
      </div>
      <WordSheet word={open} onClose={() => setOpen(null)} />
    </div>
  );
}
