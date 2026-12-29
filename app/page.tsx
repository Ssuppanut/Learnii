"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { GameRow, ProgressBar } from "@/components/GameCard";
import { StormBanner } from "@/components/games/storm/StormBanner";
import { Hanzi } from "@/components/Hanzi";
import { Icon } from "@/components/icons";
import { Term } from "@/components/Term";
import { WordSheet } from "@/components/WordSheet";
import { GAMES, bestOf, reviewWords, type GameId } from "@/lib/games";
import { LESSONS, LESSONS_PER_DAY, newWords, nextLesson } from "@/lib/lessons";
import { weekDays } from "@/lib/state";
import { MASTERED_BOX, isTaught, useStore } from "@/lib/store";
import { cx, daysBetween } from "@/lib/utils";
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
      <Link href="/me#backup" className="flex min-h-[44px] items-center justify-center text-sm text-ink-soft underline underline-offset-4">
        มีไฟล์สำรองอยู่แล้ว
      </Link>
    </div>
  );
}

/** Review rounds are this long; more than this at once is offered in pieces. */
const REVIEW_ROUND = 10;
/** Days without practice before the home page starts gently again. */
const AWAY_DAYS = 3;

interface Task {
  chars: string[];
  title: string;
  text: string;
  action: string;
  href: string;
  other: { label: string; href: string };
}

/** The one thing to do now. */
function useTask(away: boolean): Task {
  const { state, today } = useStore();
  const due = reviewWords(state);
  const lesson = nextLesson(state);
  const charsOf = (words: Word[]) => Array.from(new Set(words.flatMap((w) => [...w.hanzi]))).slice(0, 5);
  const all = { label: "ดูบทเรียนทั้งหมด", href: "/lessons" };

  if (due.length > 0) {
    const many = due.length > REVIEW_ROUND;
    return {
      chars: charsOf(due),
      title: many ? `ทบทวน ${REVIEW_ROUND} คำก่อน` : `ถึงเวลาทบทวน ${due.length} คำ`,
      text: !many
        ? "ทบทวนตอนที่กำลังจะลืม ช่วยให้จำได้นานขึ้น"
        : away
          ? `เริ่มจาก ${REVIEW_ROUND} คำที่ใกล้ลืมที่สุด ที่เหลือค่อยทำวันอื่น`
          : `ยังมีอีก ${due.length - REVIEW_ROUND} คำ ไม่ต้องทำหมดวันนี้`,
      action: "เริ่มทบทวน",
      href: "/games/flashcards?source=review&start=1",
      other: lesson ? { label: `เรียนบทที่ ${lesson.n} แทน`, href: `/lesson?id=${lesson.n}` } : all,
    };
  }
  if (!lesson) {
    return {
      chars: charsOf(LESSONS[LESSONS.length - 1].words),
      title: "เรียนครบทุกบทแล้ว",
      text: "รอบทบทวนครั้งหน้าจะขึ้นที่นี่",
      action: "เล่นเกม",
      href: "/games",
      other: all,
    };
  }
  if ((state.dayLessons[today] ?? 0) >= LESSONS_PER_DAY) {
    const known = WORDS.filter((w) => isTaught(state.words[w.hanzi]));
    return {
      chars: charsOf([...known].sort((a, b) => state.words[b.hanzi].last - state.words[a.hanzi].last)),
      title: "วันนี้เรียนคำใหม่พอแล้ว",
      text: "พรุ่งนี้คำเหล่านี้จะกลับมาให้ทบทวน ถ้ายังอยากเล่น ลองฝึกคำที่เรียนแล้ว",
      action: "เล่นกับคำที่เรียนแล้ว",
      href: `/games/${known.length >= 5 ? "match" : "flashcards"}?source=learned`,
      other: { label: "เรียนบทต่อไป", href: `/lesson?id=${lesson.n}` },
    };
  }
  const fresh = newWords(lesson, state).length;
  return {
    chars: charsOf(lesson.words),
    title: `บทที่ ${lesson.n} ${lesson.title}`,
    text: fresh < lesson.words.length ? `คำใหม่ ${fresh} คำ ที่เหลือเคยเรียนแล้ว` : `คำใหม่ ${fresh} คำ ราว 4 นาที`,
    action: `เริ่มบทที่ ${lesson.n}`,
    href: `/lesson?id=${lesson.n}`,
    other: all,
  };
}

/** Monday to Sunday: a filled dot for a day with practice, a ring around today. */
function Week() {
  const { state, today, streak } = useStore();
  const days = weekDays(today);
  const count = days.filter((d) => d in state.dayXp).length;
  return (
    <div className="shrink-0 text-right">
      <div className="flex justify-end gap-1" role="img" aria-label={`สัปดาห์นี้ฝึกแล้ว ${count} วัน`}>
        {days.map((d, i) => (
          <span key={d} className="flex w-[18px] flex-col items-center text-[11px] leading-4 text-ink-soft" aria-hidden>
            <span className={cx("flex h-4 w-4 items-center justify-center rounded-full", d === today && "ring-[1.5px] ring-ink-soft")}>
              <span className={cx("h-2.5 w-2.5 rounded-full", d in state.dayXp ? "bg-brand" : "bg-line")} />
            </span>
            {["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"][i]}
          </span>
        ))}
      </div>
      <p className="mt-0.5 text-sm font-semibold text-ink-soft">{streak >= 2 ? `ฝึกต่อเนื่อง ${streak} วัน` : count > 0 ? `สัปดาห์นี้ฝึกแล้ว ${count} วัน` : "วันนี้เริ่มสั้น ๆ ก็พอ"}</p>
    </div>
  );
}

const BACKUP_FROM = 20;
const BACKUP_DAYS = 30;

/** One quiet line, once a month at most, for someone who has something to lose. */
function BackupHint() {
  const { state, today, noteBackup } = useStore();
  const old = (d: string) => !d || Math.abs(daysBetween(d, today)) >= BACKUP_DAYS;
  const known = Object.values(state.words).filter(isTaught).length;
  if (known < BACKUP_FROM || !old(state.lastBackup) || !old(state.backupAskedAt)) return null;
  return (
    <div className="mt-4 flex items-center border-t border-line text-sm">
      <Link href="/me#backup" className="flex min-h-[44px] flex-1 items-center text-ink-soft underline underline-offset-4">
        เก็บไฟล์สำรองไว้ไหม? ใช้เวลาไม่ถึงนาที
      </Link>
      <button onClick={() => noteBackup({ backupAskedAt: today })} aria-label="ปิดคำแนะนำเรื่องไฟล์สำรอง" className="-mr-3 flex h-11 w-11 items-center justify-center text-ink-soft">
        <Icon name="x" size={18} />
      </button>
    </div>
  );
}

function Today() {
  const { state, today, todayXp } = useStore();
  const [open, setOpen] = useState<Word | null>(null);
  const wotd = useMemo(() => wordOfTheDay(), []);
  const lastDay = Object.keys(state.dayXp).sort().pop();
  const away = !!lastDay && daysBetween(lastDay, today) > AWAY_DAYS;
  const task = useTask(away);
  const goal = state.settings.dailyGoal;
  const doneToday = todayXp >= goal || (state.dayLessons[today] ?? 0) > 0;

  return (
    <div className="px-4 pt-6">
      <header className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold leading-tight">{away ? "ยินดีที่กลับมา" : greeting()}</h1>
        <Week />
      </header>

      {/* The one thing to do next */}
      <section className="mt-4">
        <PracticeRow chars={task.chars} />
        <h2 className="mt-4 text-xl font-bold">{task.title}</h2>
        <p className="mt-0.5 text-ink-soft">{task.text}</p>
        <Link href={task.href} className="btn-primary mt-3 w-full py-4 text-lg">
          {task.action}
        </Link>
        <Link href={task.other.href} className="mt-1 flex min-h-[44px] items-center justify-center font-medium text-ink-soft underline underline-offset-4">
          {task.other.label}
        </Link>
        <div className="mt-2 flex items-center gap-3 text-sm text-ink-soft">
          <span className="shrink-0">เป้าหมายวันนี้</span>
          <ProgressBar value={doneToday ? 1 : todayXp / goal} className="flex-1" color="bg-jade" />
          <span className={cx("shrink-0", doneToday && "font-semibold text-jade")}>{doneToday ? "วันนี้ครบแล้ว" : `${todayXp} / ${goal} XP`}</span>
        </div>
        <BackupHint />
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
