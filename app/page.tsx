"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { GameCard, ProgressBar } from "@/components/GameCard";
import { StormBanner } from "@/components/games/storm/StormBanner";
import { Hanzi } from "@/components/Hanzi";
import { Icon } from "@/components/icons";
import { WordSheet } from "@/components/WordSheet";
import { GAMES, reviewWords } from "@/lib/games";
import { MASTERED_BOX, useStore } from "@/lib/store";
import { byLevel, wordOfTheDay, type Word } from "@/lib/words";

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return { zh: "早上好", th: "อรุณสวัสดิ์" };
  if (h < 17) return { zh: "下午好", th: "สวัสดีตอนบ่าย" };
  return { zh: "晚上好", th: "สวัสดีตอนเย็น" };
}

export default function Home() {
  const { state, todayXp, streak, ready } = useStore();
  const [open, setOpen] = useState<Word | null>(null);
  const wotd = useMemo(() => wordOfTheDay(), []);
  const due = ready ? reviewWords(state).length : 0;
  const goal = state.settings.dailyGoal;
  const hi = greeting();

  const mastered = (level: 1 | 2) => byLevel(level).filter((w) => (state.words[w.hanzi]?.box ?? 0) >= MASTERED_BOX).length;

  return (
    <div className="px-4 pt-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="font-han text-sm font-medium text-brand">{hi.zh}！</p>
          <h1 className="text-2xl font-bold">{hi.th}</h1>
        </div>
        <div className="flex gap-2">
          <span className="card flex items-center gap-1 px-3 py-1.5 text-sm font-semibold text-brand" title="วันต่อเนื่อง">
            <Icon name="flame" size={18} fill="currentColor" strokeWidth={0} /> {streak}
          </span>
          <span className="card flex items-center gap-1 px-3 py-1.5 text-sm font-semibold text-gold" title="XP ทั้งหมด">
            <Icon name="bolt" size={18} fill="currentColor" strokeWidth={0} /> {state.xp}
          </span>
        </div>
      </header>

      <section className="card mt-5 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">เป้าหมายวันนี้</span>
          <span className="text-ink-soft">
            {Math.min(todayXp, goal)} / {goal} XP
          </span>
        </div>
        <ProgressBar value={todayXp / goal} className="mt-2" color={todayXp >= goal ? "bg-jade" : "bg-brand"} />
        <p className="mt-2 text-xs text-ink-soft">
          {todayXp >= goal ? "เยี่ยมมาก! ทำครบเป้าหมายวันนี้แล้ว 🎉" : streak > 0 ? `เล่นต่อเพื่อรักษาสถิติ ${streak} วันติดต่อกัน` : "เล่นเกมสักรอบเพื่อเริ่มนับวันต่อเนื่อง"}
        </p>
      </section>

      <section className="mt-4 overflow-hidden rounded-2xl bg-[#b8322a] text-white">
        <button onClick={() => setOpen(wotd)} className="flex w-full items-center gap-4 p-4 text-left">
          <div className="tianzige flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-[#fff8ee] text-[#2a1f1b] [--line:#ecd9c4]">
            <Hanzi word={wotd} pinyin={false} serif className="text-5xl" colors={false} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-white/75">คำศัพท์ประจำวัน · 每日一词</p>
            <p className="mt-1 text-xl font-semibold">{wotd.pinyin}</p>
            <p className="truncate text-white/90">{wotd.meaning}</p>
            <p className="mt-1 text-xs text-white/70">แตะเพื่อดูวิธีเขียนและตัวอย่าง →</p>
          </div>
        </button>
      </section>

      {due > 0 && (
        <Link href="/games/flashcards?source=review" className="card mt-4 flex items-center gap-3 border-gold/40 bg-gold-tint p-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold text-white">
            <Icon name="refresh" />
          </span>
          <div className="flex-1">
            <p className="font-semibold">ถึงเวลาทบทวน {due} คำ</p>
            <p className="text-xs text-ink-soft">ทบทวนตามรอบความจำ ช่วยให้จำได้นานขึ้น</p>
          </div>
          <Icon name="right" className="text-gold" />
        </Link>
      )}

      <section className="mt-6">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-lg font-bold">เกมฝึกคำ</h2>
          <Link href="/games" className="text-sm font-medium text-brand">
            ดูทั้งหมด
          </Link>
        </div>
        <StormBanner best={state.best.storm} />
        <div className="mt-3 grid grid-cols-2 gap-3">
          {GAMES.filter((g) => !g.standalone).slice(0, 6).map((g) => (
            <GameCard key={g.id} game={g} compact best={state.best[g.id]} />
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-lg font-bold">ความคืบหน้า</h2>
        <div className="space-y-3">
          {([1, 2] as const).map((lv) => {
            const total = byLevel(lv).length;
            const m = mastered(lv);
            return (
              <Link key={lv} href={`/dictionary?level=${lv}`} className="card block p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">HSK {lv}</span>
                  <span className="text-ink-soft">
                    จำได้ {m} / {total} คำ
                  </span>
                </div>
                <ProgressBar value={m / total} className="mt-2" color={lv === 1 ? "bg-jade" : "bg-sky"} />
              </Link>
            );
          })}
        </div>
      </section>

      <WordSheet word={open} onClose={() => setOpen(null)} />
    </div>
  );
}
