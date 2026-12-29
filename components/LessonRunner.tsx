"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { distractors, lookalikeWords, poolFor } from "@/lib/games";
import { LESSONS, lessonDone, lessonSentence, newWords, type Lesson } from "@/lib/lessons";
import { confusable } from "@/lib/parts";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";
import { speak } from "@/lib/speech";
import type { Sentence, Word } from "@/lib/words";
import { isTaught, useStore } from "@/lib/store";
import { strokeCount } from "@/lib/strokes";
import { useBackGuard } from "@/lib/useBackGuard";
import { useTapGuard } from "@/lib/useTapGuard";
import { cx, shuffle } from "@/lib/utils";
import { CharPad } from "./CharPad";
import { LookalikePair } from "./CharParts";
import { Pinyin } from "./Hanzi";
import { Icon } from "./icons";
import { Page } from "./LessonPage";
import { ReviewDays } from "./ReviewDays";
import { SpeakButton } from "./SpeakButton";
import { Feedback } from "./games/Feedback";
import { SentenceGame } from "./games/SentenceGame";
import { TeachWords, WordCard } from "./games/TeachWords";

const MAX_STROKES = 7;

type Stage = "open" | "teach" | "meaning" | "reverse" | "write" | "sentence" | "end";

/** `id` comes from the address, so it can be anything. */
export function LessonRunner({ id }: { id: string | null }) {
  const router = useRouter();
  const { ready } = useStore();
  const lesson = id && /^\d+$/.test(id) ? LESSONS[Number(id) - 1] : undefined;
  useEffect(() => {
    if (!lesson) router.replace("/lessons");
  }, [lesson, router]);
  // What has been learned is only known on this device.
  if (!ready || !lesson) return <div className="min-h-dvh" aria-busy="true" />;
  return <Run key={lesson.n} lesson={lesson} />;
}

let askedToPersist = false;

function Run({ lesson }: { lesson: Lesson }) {
  const router = useRouter();
  const { state, answer, wroteChar, finishGame, finishLesson } = useStore();
  const [stage, setStage] = useState<Stage>("open");
  const [testing, setTesting] = useState(false);
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const [inked, setInked] = useState<Set<string>>(new Set());
  // Fixed when the lesson opens: answering changes them.
  const [fresh] = useState(() => newWords(lesson, state));
  const [again] = useState(() => lessonDone(lesson, state));
  const [char] = useState(() => charToWrite(lesson, state.chars));
  const [sentence, setSentence] = useState<Sentence[] | null>(null);
  const ignoreEarlyTaps = useTapGuard(stage !== "open", stage);

  const go = (s: Stage) => {
    setStage(s);
    window.scrollTo(0, 0);
  };
  const unsaved = stage === "teach" || stage === "meaning" || stage === "reverse";
  const mayLeave = () => !unsaved || confirm("ออกจากบทนี้ไหม? คำในบทนี้ยังไม่ถูกบันทึก");
  // Leaving replaces the lesson in the history, so Back afterwards doesn't open it again. While
  // guarded there is an extra entry on top: step back over it first.
  const leaving = useRef(false);
  const leave = () => {
    if (!mayLeave()) return;
    if (!unsaved) return router.replace("/");
    leaving.current = true;
    window.history.back();
  };
  useBackGuard(unsaved, () => {
    if (leaving.current) return router.replace("/");
    if (!mayLeave()) return true;
    setMissed(new Set());
    setInked(new Set());
    setTesting(false);
    setStage("open");
  });

  const missWord = (w: Word) => setMissed((m) => new Set(m).add(w.hanzi));

  // Every word has been recalled both ways: this is where the lesson is saved, so leaving during
  // the writing or the sentence loses nothing.
  const save = () => {
    const redo = lessonDone(lesson, state); // also when another tab finished it meanwhile
    lesson.words.forEach((w) => answer(w.hanzi, !missed.has(w.hanzi)));
    finishGame("lesson", redo ? 10 : 25, 0);
    if (!redo) finishLesson();
    playFinish(state.settings.sound);
    if (!askedToPersist) {
      askedToPersist = true;
      // Asks the browser not to clear the progress. It may refuse, so nothing is promised.
      void navigator.storage?.persist?.().catch(() => {});
    }
    const s = lessonSentence(lesson, state);
    setSentence(s ? [s] : null);
    go(testing ? "end" : char ? "write" : s ? "sentence" : "end");
  };

  if (stage === "teach") {
    return (
      <div onClickCapture={ignoreEarlyTaps}>
        <TeachWords words={fresh.length ? fresh : lesson.words} title={`บทที่ ${lesson.n} ${lesson.title}`} doneLabel="ลองนึกดู" terms={Object.values(state.words).filter(isTaught).length < 10} onDone={() => go("meaning")} onQuit={leave} />
      </div>
    );
  }

  const back = missed.size > 0;
  return (
    <div onClickCapture={ignoreEarlyTaps} className="flex min-h-dvh flex-col px-5">
      <div className="flex items-center gap-3 py-2">
        <button onClick={leave} aria-label="ออกจากบทเรียน" className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-soft">
          <Icon name="x" size={24} />
        </button>
        {stage === "meaning" || stage === "reverse" ? (
          <InkRow words={lesson.words} inked={inked} />
        ) : (
          stage !== "open" && <p className="truncate font-semibold text-ink-soft">{`บทที่ ${lesson.n} ${lesson.title}`}</p>
        )}
      </div>

      {stage === "open" && (
        <Page
          title={`บทที่ ${lesson.n} ${lesson.title}`}
          action={again ? "ทบทวนบทนี้" : "เริ่มเรียน"}
          onNext={() => go("teach")}
          second={{
            label: "รู้แล้ว ข้ามไปทดสอบ",
            onClick: () => {
              setTesting(true);
              go("meaning");
            },
          }}
        >
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-4" lang="zh-CN">
            {lesson.words.map((w) => (
              <li key={w.hanzi} className="flex pl-[1.5px]">
                {[...w.hanzi].map((c, i) => (
                  <span key={i} className={cx("mizige -ml-[1.5px] flex items-center justify-center font-hanserif leading-none", w.hanzi.length > 2 ? "h-14 w-14 text-4xl" : "h-[4.5rem] w-[4.5rem] text-5xl")}>
                    {c}
                  </span>
                ))}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-center text-ink-soft">
            {again ? "เรียนบทนี้ครบแล้ว ทำซ้ำได้เสมอ" : fresh.length < lesson.words.length ? `คำใหม่ ${fresh.length} คำ อีก ${lesson.words.length - fresh.length} คำเคยเรียนแล้ว` : `คำใหม่ ${fresh.length} คำ ราว 4 นาที`}
          </p>
        </Page>
      )}

      {(stage === "meaning" || stage === "reverse") && (
        <Recall
          key={stage}
          mode={stage}
          words={lesson.words}
          teachMissed={testing}
          onMiss={missWord}
          onRight={(w) => stage === "reverse" && setInked((s) => new Set(s).add(w.hanzi))}
          onDone={() => (stage === "meaning" ? go("reverse") : save())}
        />
      )}

      {stage === "write" && char && <WriteOne char={char} onWrote={wroteChar} onDone={() => go(sentence ? "sentence" : "end")} last={!sentence} />}

      {stage === "sentence" && sentence && (
        <div className="-mx-4 pt-2">
          <SentenceGame words={[]} count={1} level={null} only={sentence} title="อ่านประโยคนี้ได้แล้ว ลองเรียงดู" lastLabel="ต่อไป" onProgress={noProgress} onFinish={() => go("end")} />
        </div>
      )}

      {stage === "end" && (
        <Page title={again ? "ทบทวนบทนี้แล้ว" : `รู้จักเพิ่ม ${fresh.length} คำ`} action="ไปหน้าหลัก" onNext={leave}>
          <ReviewDays words={lesson.words} missed={missed} meanings />
          <p className="mt-5 leading-relaxed text-ink-soft">{back ? "คำที่พลาดจะชวนทบทวนอีกครั้งเร็ว ๆ นี้ คำที่ตอบถูกแอปจะเว้นวันไว้ก่อน" : "แอปเว้นวันไว้ให้ เพราะนึกอีกครั้งตอนใกล้ลืมช่วยให้จำได้นาน"}</p>
        </Page>
      )}
    </div>
  );
}

const noProgress = () => {};

/** The easiest character of the lesson that hasn't been written yet. */
function charToWrite(l: Lesson, written: Record<string, number>): string | null {
  const chars = Array.from(new Set(l.words.flatMap((w) => [...w.hanzi]))).filter((c) => !written[c] && strokeCount(c) <= MAX_STROKES);
  return chars.sort((a, b) => strokeCount(a) - strokeCount(b))[0] ?? null;
}

/** One square per word. It stays empty until the word is recalled, so it never gives an answer away. */
function InkRow({ words, inked }: { words: Word[]; inked: Set<string> }) {
  return (
    <div className="flex min-w-0 flex-1 gap-1" role="img" aria-label={`นึกตัวจีนได้แล้ว ${inked.size} จาก ${words.length} คำ`}>
      {words.map((w) => (
        <span key={w.hanzi} lang="zh-CN" className="mizige flex h-9 min-w-0 flex-1 items-center justify-center overflow-hidden whitespace-nowrap font-hanserif leading-none">
          {inked.has(w.hanzi) && <span className={cx("ink-in", w.hanzi.length === 1 ? "text-2xl" : w.hanzi.length === 2 ? "text-base" : w.hanzi.length === 3 ? "text-xs" : "text-[10px]")}>{w.hanzi}</span>}
        </span>
      ))}
    </div>
  );
}

/** Asks every word once, and a missed one again until it is right. */
function Recall({ mode, words, teachMissed, onMiss, onRight, onDone }: { mode: "meaning" | "reverse"; words: Word[]; /** Show the word before asking it again: it was never taught. */ teachMissed: boolean; onMiss: (w: Word) => void; onRight: (w: Word) => void; onDone: () => void }) {
  const { state } = useStore();
  const [queue, setQueue] = useState<Word[]>(() => shuffle(words));
  const [turn, setTurn] = useState(0);
  const [pick, setPick] = useState<Word | null>(null);
  const [show, setShow] = useState<Set<string>>(new Set());
  const q = queue[0];
  const known = useRef(state);

  const options = useMemo(() => {
    const taught = poolFor("learned", known.current);
    const pool = Array.from(new Set([...words, ...taught]));
    const alike = mode === "reverse" ? lookalikeWords(q, teachMissed ? taught : pool) : [];
    return shuffle([q, ...distractors(q, 2, pool, { only: true, first: alike })]);
    // A new set for every turn, also when the same word comes back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, turn]);

  if (pick === null && show.has(q.hanzi)) {
    return (
      <Page
        title="ดูคำนี้อีกครั้ง"
        action="ลองนึกดู"
        onNext={() => {
          const next = new Set(show);
          next.delete(q.hanzi);
          setShow(next);
        }}
      >
        <WordCard key={turn} word={q} />
      </Page>
    );
  }

  const right = pick === q;
  const alike = pick && !right ? confusable(q, pick) : null;
  const next = () => {
    const rest = right ? queue.slice(1) : [...queue.slice(1), q];
    if (rest.length === 0) return onDone();
    setQueue(rest);
    setTurn(turn + 1);
    setPick(null);
    window.scrollTo(0, 0);
  };

  return (
    <div className={cx("pt-2", pick && "pb-64")}>
      <h1 className="text-xl font-bold">
        {mode === "meaning" ? "คำนี้แปลว่าอะไร" : "คำไหนมีความหมายนี้"}
        <span className="ml-2 text-sm font-normal text-ink-soft">เหลือ {queue.length} คำ</span>
      </h1>
      <div className="mt-4 flex min-h-[7rem] items-center justify-center">
        {mode === "meaning" ? (
          <div className="flex pl-[1.5px]" lang="zh-CN">
            {[...q.hanzi].map((c, i) => (
              <span key={i} className={cx("mizige -ml-[1.5px] flex items-center justify-center font-hanserif leading-none", q.hanzi.length > 2 ? "h-[4.4rem] w-[4.4rem] text-5xl" : "h-28 w-28 text-7xl")}>
                {c}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-center text-3xl font-semibold">{q.meaning}</p>
        )}
      </div>
      <div className="mt-6 grid gap-3">
        {options.map((o) => (
          <button
            key={o.hanzi}
            disabled={pick !== null}
            onClick={() => {
              setPick(o);
              if (o === q) onRight(q);
              else {
                onMiss(q);
                if (teachMissed) setShow(new Set(show).add(q.hanzi));
              }
              (o === q ? playCorrect : playWrong)(state.settings.sound);
              setTimeout(() => speak(q.hanzi, state.settings.rate), 150);
            }}
            lang={mode === "reverse" ? "zh-CN" : undefined}
            className={cx("option", mode === "reverse" && "py-2 text-center font-hanserif text-3xl", pick !== null && (o === q ? "option-right" : o === pick ? "option-wrong" : "opacity-60"))}
          >
            {mode === "meaning" ? o.meaning : o.hanzi}
          </button>
        ))}
      </div>
      {pick !== null && (
        <Feedback key={turn} correct={right} onNext={next}>
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="font-han text-xl" lang="zh-CN">
              {q.hanzi}
            </span>
            <Pinyin word={q} />
            <span className="text-ink-soft">{q.meaning}</span>
            <SpeakButton text={q.hanzi} size="sm" />
          </span>
          {alike && <LookalikePair chars={[alike.b, alike.a]} note={alike.note} />}
        </Feedback>
      )}
    </div>
  );
}

/** Trace once, then write once from memory. */
function WriteOne({ char, onWrote, onDone, last }: { char: string; onWrote: (c: string) => void; onDone: () => void; last: boolean }) {
  const [own, setOwn] = useState(false);
  const [done, setDone] = useState(false);
  // "Write it yourself" and "skip" share a place on the screen.
  const ignoreEarlyTaps = useTapGuard(own);
  return (
    <div onClickCapture={ignoreEarlyTaps} className="flex flex-1 flex-col">
      <Page
        title={own ? "คราวนี้เขียนเอง" : "ลองเขียนหนึ่งตัว"}
        action={!done ? "ข้ามขั้นนี้" : !own ? "ลองเขียนเอง" : last ? "ดูคำที่เรียน" : "ลองอ่านประโยค"}
        onNext={() => {
          if (!done || own) return onDone();
          setOwn(true);
          setDone(false);
        }}
      >
        <p className="mb-4 text-center text-ink-soft">{own ? "ไม่มีเส้นนำ เขียนจากความจำ ถ้าติดจะมีขีดใบ้ให้" : "ดูลำดับขีดหนึ่งครั้ง แล้วลากนิ้วทับเส้นจาง"}</p>
        <div className="flex justify-center">
          <CharPad
            key={String(own)}
            char={char}
            size={260}
            guide={own ? "none" : "full"}
            demo={!own}
            onDone={() => {
              onWrote(char);
              setDone(true);
            }}
          />
        </div>
        <p className="mt-3 min-h-[1.5rem] text-center font-semibold text-jade" role="status">
          {done && "เขียนครบทุกขีดแล้ว"}
        </p>
      </Page>
    </div>
  );
}
