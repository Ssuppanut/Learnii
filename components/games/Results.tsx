"use client";

import Link from "next/link";
import type { GameMeta } from "@/lib/games";
import { useStore } from "@/lib/store";
import { Icon } from "../icons";
import { WordRow } from "../WordRow";
import { WordSheet } from "../WordSheet";
import { useState } from "react";
import type { Word } from "@/lib/words";
import type { GameResult } from "./types";

export function Results({ game, result, onAgain, onSetup }: { game: GameMeta; result: GameResult; onAgain: () => void; onSetup: () => void }) {
  const { state, todayXp, streak, toggleNotebook, inNotebook } = useStore();
  const [open, setOpen] = useState<Word | null>(null);
  const pct = result.total ? Math.round((result.correct / result.total) * 100) : 0;
  const praise = pct >= 90 ? { zh: "太棒了！", th: "ยอดเยี่ยม!" } : pct >= 70 ? { zh: "很好！", th: "ดีมาก!" } : pct >= 40 ? { zh: "加油！", th: "สู้ ๆ นะ!" } : { zh: "再试试！", th: "ลองอีกครั้ง!" };
  const unsaved = result.wrong.filter((w) => !inNotebook(w.hanzi));

  return (
    <div className="flex min-h-dvh flex-col px-4 pb-8 pt-10">
      <div className="animate-pop text-center">
        <p className="font-han text-5xl font-bold text-brand">{praise.zh}</p>
        <h1 className="mt-2 text-2xl font-bold">{praise.th}</h1>
        <p className="mt-1 text-ink-soft">{game.title}</p>
      </div>

      <div className="mt-8 grid grid-cols-3 gap-2 text-center">
        <div className="card p-3">
          <p className="text-2xl font-bold text-jade">{pct}%</p>
          <p className="text-xs text-ink-soft">
            ถูก {result.correct}/{result.total}
          </p>
        </div>
        <div className="card p-3">
          <p className="text-2xl font-bold text-gold">+{result.xp}</p>
          <p className="text-xs text-ink-soft">XP · วันนี้ {todayXp}</p>
        </div>
        <div className="card p-3">
          <p className="text-2xl font-bold text-brand">{streak}</p>
          <p className="text-xs text-ink-soft">วันติดต่อกัน</p>
        </div>
      </div>
      {result.note && <p className="mt-3 text-center text-sm text-ink-soft">{result.note}</p>}
      {state.best[game.id] === result.score && result.score > 0 && (
        <p className="mt-3 text-center text-sm font-semibold text-gold">🏆 สถิติใหม่! คะแนน {result.score}</p>
      )}

      {result.wrong.length > 0 && (
        <section className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">คำที่ควรทบทวน ({result.wrong.length})</h2>
            {unsaved.length > 0 && (
              <button onClick={() => unsaved.forEach((w) => toggleNotebook(w.hanzi))} className="flex items-center gap-1 text-sm font-medium text-brand">
                <Icon name="plus" size={16} /> เก็บทั้งหมด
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

      <div className="mt-auto grid gap-2 pt-8">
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
      </div>
      <WordSheet word={open} onClose={() => setOpen(null)} />
    </div>
  );
}
