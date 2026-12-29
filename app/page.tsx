"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { GameRow, ProgressBar } from "@/components/GameCard";
import { StormBanner } from "@/components/games/storm/StormBanner";
import { Hanzi } from "@/components/Hanzi";
import { Icon } from "@/components/icons";
import { Term } from "@/components/Term";
import { WordSheet } from "@/components/WordSheet";
import { GAMES, bestOf, nextNewWords, reviewWords, type GameId } from "@/lib/games";
import { MASTERED_BOX, isTaught, useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import { WORDS, byLevel, wordOfTheDay, type Word } from "@/lib/words";

const SHORTCUTS: GameId[] = ["flashcards", "pinyin", "sentence"];

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "อรุณสวัสดิ์";
  if (h < 17) return "สวัสดีตอนบ่าย";
  return "สวัสดีตอนเย็น";
}

export default function Home() {
  const { ready, isNew } = useStore();
  // The page depends on this device's clock and saved progress, which the server can't know.
  if (!ready) return <div className="min-h-dvh" aria-busy="true" />;
  return isNew ? <FirstVisit /> : <Today />;
}

/** One line of a practice sheet: a character per square. */
function PracticeRow({ chars }: { chars: string[] }) {
  return (
    <div className="grid grid-cols-5 pl-[1.5px]" aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} lang="zh-CN" className="mizige -ml-[1.5px] flex aspect-square items-center justify-center font-hanserif text-[2.6rem] leading-none">
          {chars[i] ?? ""}
        </span>
      ))}
    </div>
  );
}

function FirstVisit() {
  const { finishIntro, state } = useStore();
  return (
    <div className="flex min-h-[calc(100dvh-6rem)] flex-col px-5 pt-6">
      <p className="font-semibold text-ink-soft">
        Learnii{" "}
        <span lang="zh-CN" className="font-han">
          汉语
        </span>
      </p>
      <div className="flex flex-1 flex-col justify-center py-6">
        <div className="flex justify-center" lang="zh-CN" aria-label="你好">
          {["你", "好"].map((c, i) => (
            <span key={c} aria-hidden className={cx("mizige flex h-36 w-36 items-center justify-center font-hanserif text-8xl", i > 0 && "-ml-[1.5px]")}>
              {c}
            </span>
          ))}
        </div>
        <h1 className="mt-7 text-3xl font-bold leading-tight">เริ่มเรียนจีนจากคำว่าสวัสดี</h1>
        <p className="mt-2 text-lg leading-relaxed text-ink-soft">บทแรกใช้เวลาราว 5 นาที รู้จัก 5 คำ เข้าใจวิธีอ่าน และเขียนเองได้ 2 ตัว ไม่ต้องรู้อะไรมาก่อน</p>
      </div>
      <Link href="/start" className="btn-primary w-full py-4 text-lg">
        {state.introStep ? "เรียนบทแรกต่อ" : "เริ่มบทแรก"}
      </Link>
      <button onClick={() => finishIntro("skipped")} className="mt-1 min-h-[48px] w-full font-medium text-ink-soft underline underline-offset-4">
        เคยเรียนมาแล้ว ข้ามไปหน้าหลัก
      </button>
    </div>
  );
}

function Today() {
  const { state, todayXp, streak, teachFirst } = useStore();
  const [open, setOpen] = useState<Word | null>(null);
  const wotd = useMemo(() => wordOfTheDay(), []);
  const due = reviewWords(state);
  const goal = state.settings.dailyGoal;
  const nextLevel = byLevel(1).some((w) => !isTaught(state.words[w.hanzi])) ? 1 : 2;
  const upcoming = due.length > 0 ? due : nextNewWords(byLevel(nextLevel), 5, state);
  const chars = Array.from(new Set(upcoming.flatMap((w) => [...w.hanzi]))).slice(0, 5);
  const doneToday = todayXp >= goal;

  return (
    <div className="px-4 pt-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{greeting()}</h1>
        <p className="flex items-center gap-1 text-sm font-semibold text-ink-soft">
          <Icon name="flame" size={18} className={streak > 0 ? "text-brand" : "text-ink-faint"} fill="currentColor" strokeWidth={0} /> ต่อเนื่อง {streak} วัน
        </p>
      </header>

      {/* The one thing to do next */}
      <section className="mt-4">
        <PracticeRow chars={chars} />
        <h2 className="mt-4 text-xl font-bold">
          {due.length > 0 ? `ถึงเวลาทบทวน ${due.length} คำ` : upcoming.length === 0 ? "ฝึกครบทุกคำแล้ว" : teachFirst ? `เรียนคำใหม่ ${upcoming.length} คำ` : `ฝึกคำ HSK ${nextLevel}`}
        </h2>
        <p className="mt-0.5 text-ink-soft">
          {due.length > 0 ? "ทบทวนตอนที่กำลังจะลืม ช่วยให้จำได้นานขึ้น" : upcoming.length > 0 ? (teachFirst ? `คำชุดถัดไปของ HSK ${nextLevel} สอนก่อนแล้วค่อยถาม` : "ทายความหมายจากตัวอักษร รอบละ 10 ข้อ") : "เล่นเกมเพื่อฝึกต่อได้เลย รอบทบทวนครั้งหน้าจะขึ้นที่นี่"}
        </p>
        <Link href={due.length > 0 ? "/games/flashcards?source=review" : `/games/meaning?source=hsk${nextLevel}`} className="btn-primary mt-3 w-full py-4 text-lg">
          {due.length > 0 ? "เริ่มทบทวน" : upcoming.length > 0 && teachFirst ? "เริ่มเรียน" : "เริ่มเล่น"}
        </Link>
        <div className="mt-4 flex items-center gap-3 text-sm text-ink-soft">
          <span className="shrink-0">เป้าหมายวันนี้</span>
          <ProgressBar value={todayXp / goal} className="flex-1" color="bg-jade" />
          <span className={cx("shrink-0", doneToday && "font-semibold text-jade")}>{doneToday ? `ครบแล้ว ${todayXp} XP` : `${todayXp} / ${goal} XP`}</span>
        </div>
      </section>

      <button onClick={() => setOpen(wotd)} className="mt-6 flex w-full items-center gap-4 rounded-2xl bg-[#b8322a] p-4 text-left text-white">
        <span className="tianzige flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-[#fff8ee] text-[#2a1f1b] [--line:#ecd9c4]">
          <Hanzi word={wotd} pinyin={false} serif className={wotd.hanzi.length > 2 ? "text-2xl" : wotd.hanzi.length > 1 ? "text-4xl" : "text-5xl"} colors={false} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm">คำศัพท์ประจำวัน</span>
          <span className="mt-1 block text-xl font-semibold">{wotd.pinyin}</span>
          <span className="block">{wotd.meaning}</span>
        </span>
        <Icon name="right" size={20} />
      </button>

      <section className="mt-7">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-bold">ฝึกแบบอื่น</h2>
          <Link href="/games" className="flex min-h-[44px] items-center px-2 text-sm font-medium text-brand">
            ดูเกมทั้งหมด
          </Link>
        </div>
        <StormBanner best={bestOf("storm", state)} />
        <ul className="mt-2 divide-y divide-line">
          {SHORTCUTS.map((id) => {
            const g = GAMES.find((x) => x.id === id)!;
            return <GameRow key={id} game={g} />;
          })}
        </ul>
      </section>

      <section className="mt-6 pb-4">
        <h2 className="text-lg font-bold">คำที่จำได้แล้ว</h2>
        <p className="text-sm text-ink-soft">นับเมื่อตอบถูกตามรอบทบทวน 4 ครั้งในวันต่างกัน</p>
        <ul className="mt-2 divide-y divide-line">
          {([1, 2] as const).map((lv) => {
            const total = WORDS.filter((w) => w.level === lv).length;
            const m = byLevel(lv).filter((w) => (state.words[w.hanzi]?.box ?? 0) >= MASTERED_BOX).length;
            return (
              <li key={lv}>
                <Link href={`/dictionary?level=${lv}`} className="flex min-h-[48px] items-center gap-3 text-sm">
                  <span className="w-12 font-semibold">HSK {lv}</span>
                  <ProgressBar value={m / total} className="flex-1" color="bg-jade" />
                  <span className="text-ink-soft">
                    จำได้ {m} / {total} คำ
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Term name="hsk" />
      </section>

      <WordSheet word={open} onClose={() => setOpen(null)} />
    </div>
  );
}
