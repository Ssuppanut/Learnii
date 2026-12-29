"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FIRST_LESSON } from "@/lib/data/starter";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";
import { speak, useVoiceStatus } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { useBackGuard } from "@/lib/useBackGuard";
import { useTapGuard } from "@/lib/useTapGuard";
import { cx, shuffle } from "@/lib/utils";
import { WORD_MAP, type Word } from "@/lib/words";
import { CharPad } from "./CharPad";
import { Pinyin } from "./Hanzi";
import { Icon } from "./icons";
import { SpeakButton } from "./SpeakButton";
import { ToneLine } from "./ToneLine";
import { WordCard } from "./games/TeachWords";

const word = (h: string) => WORD_MAP.get(h)!;
const WORDS5 = FIRST_LESSON.map(word);

const STEPS = ["hello", "parts", "tones", "tonequiz", "more", "write", "recall", "end"] as const;
type Step = (typeof STEPS)[number];

/** A five-minute first lesson: hear a word, learn how it is spelled and pitched, write, then recall. */
export function FirstLesson() {
  // The saved step is only known on this device, so nothing is shown until it has been read.
  return useStore().ready ? <Lesson /> : <div className="min-h-dvh" aria-busy="true" />;
}

function Lesson() {
  const router = useRouter();
  const { finishIntro, setIntroStep, finishGame, answer, wroteChar, isDue, state } = useStore();
  const voice = useVoiceStatus();
  const [step, setStep] = useState<Step>(() => STEPS.find((s) => s === state.introStep) ?? "hello");
  const at = STEPS.indexOf(step);
  const ignoreEarlyTaps = useTapGuard(step === "end");

  const leave = () => {
    if (step === "end") setIntroStep("");
    router.push("/");
  };
  useBackGuard(at > 0 && step !== "end", () => {
    if (!confirm("ออกจากบทแรกไหม? ครั้งหน้าจะเรียนต่อจากขั้นนี้")) return true;
    router.replace("/");
  });

  const go = (s: Step) => {
    setStep(s);
    setIntroStep(s);
    window.scrollTo(0, 0);
  };
  const next = () => go(STEPS[at + 1]);

  const due = WORDS5.filter((w) => isDue(w.hanzi)).length;

  const finishRecall = (missed: Set<string>) => {
    WORDS5.forEach((w) => answer(w.hanzi, !missed.has(w.hanzi)));
    if (state.intro !== "done") finishGame("intro", 25, 0);
    finishIntro("done");
    playFinish(state.settings.sound);
    go("end");
  };

  return (
    <div onClickCapture={ignoreEarlyTaps} className="flex min-h-dvh flex-col px-5">
      <div className="flex items-center gap-3 py-2">
        <button onClick={() => (at > 0 && step !== "end" ? go(STEPS[at - 1]) : leave())} aria-label={at > 0 && step !== "end" ? "ขั้นก่อนหน้า" : "ออกจากบทเรียน"} className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-soft">
          <Icon name={at > 0 && step !== "end" ? "left" : "x"} size={24} />
        </button>
        <div className="flex flex-1 gap-1" role="img" aria-label={`ขั้นที่ ${at + 1} จาก ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <span key={s} className={cx("h-1.5 flex-1 rounded-full", i <= at ? "bg-brand" : "bg-line")} />
          ))}
        </div>
      </div>

      {step === "hello" && (
        <Page title="คำทักทายคำแรก" action="ต่อไป" onNext={next}>
          <WordCard word={word("你好")} simple />
          <p className="mt-5 text-center text-ink-soft">{voice === "none" ? "เครื่องนี้ไม่มีเสียงภาษาจีน จึงฟังไม่ได้ แต่เรียนต่อได้ตามปกติ" : "แตะลำโพงเพื่อฟัง แล้วลองพูดตาม"}</p>
        </Page>
      )}

      {step === "parts" && (
        <Page title="หนึ่งตัวอักษร อ่านหนึ่งพยางค์" action="ต่อไป" onNext={next}>
          <div className="flex justify-center gap-6">
            {[
              ["你", "nǐ", "คุณ"],
              ["好", "hǎo", "ดี"],
            ].map(([c, py, th]) => (
              <div key={c} className="text-center">
                <span lang="zh-CN" className="mizige flex h-28 w-28 items-center justify-center font-hanserif text-7xl">
                  {c}
                </span>
                <p className="mt-2 text-2xl font-semibold">{py}</p>
                <p className="text-ink-soft">{th}</p>
              </div>
            ))}
          </div>
          <dl className="mt-8 space-y-4">
            <div className="flex gap-4">
              <dt className="w-24 shrink-0 text-3xl font-semibold">hao</dt>
              <dd>
                <b>พินอิน</b> คือคำอ่านที่เขียนด้วยอักษรอังกฤษ ใช้บอกว่าตัวจีนออกเสียงอย่างไร
              </dd>
            </div>
            <div className="flex gap-4">
              <dt className="w-24 shrink-0 text-3xl font-semibold">
                h<span className="text-brand">ǎ</span>o
              </dt>
              <dd>
                <b>วรรณยุกต์</b> คือขีดบนสระ บอกว่าเสียงขึ้น ลง หรืออยู่ระดับเดิม
              </dd>
            </div>
          </dl>
        </Page>
      )}

      {step === "tones" && (
        <Page title="เสียงเปลี่ยน ความหมายเปลี่ยน" action="ลองแยกเสียง" onNext={next}>
          <p className="text-ink-soft">ภาษาจีนมี 4 เสียง เส้นคือระดับเสียงจากต้นถึงท้ายพยางค์ ยิ่งอยู่สูง เสียงยิ่งสูง</p>
          <ul className="mt-4 divide-y divide-line">
            {(
              [
                [1, "mā", "妈", "แม่", "สูงเรียบ"],
                [2, "má", "麻", "ป่าน", "ขึ้น"],
                [3, "mǎ", "马", "ม้า", "ต่ำ"],
                [4, "mà", "骂", "ด่า", "ตก"],
              ] as const
            ).map(([t, py, zh, th, how]) => (
              <li key={t} className="flex items-center gap-4 py-3">
                <ToneLine tone={t} width={72} draw />
                <span className="w-14 text-2xl font-semibold" style={{ color: `var(--tone-${t})` }}>
                  {py}
                </span>
                <span className="flex-1">
                  <b>{how}</b>
                  <span className="block text-sm text-ink-soft">
                    <span lang="zh-CN" className="font-han">
                      {zh}
                    </span>{" "}
                    {th}
                  </span>
                </span>
                <SpeakButton text={zh} size="sm" label={`ฟัง ${py}`} />
              </li>
            ))}
          </ul>
        </Page>
      )}

      {step === "tonequiz" && <ToneQuiz sound={state.settings.sound} rate={state.settings.rate} silent={voice === "none"} onDone={next} />}

      {step === "more" && <MoreWords onDone={next} />}

      {step === "write" && <WriteTwo onWrote={wroteChar} onDone={next} />}

      {step === "recall" && <Recall onDone={finishRecall} />}

      {step === "end" && (
        <Page title="รู้จัก 5 คำแรกแล้ว" action="ไปหน้าหลัก" onNext={leave}>
          <ul className="divide-y divide-line">
            {WORDS5.map((w) => (
              <li key={w.hanzi} className="flex items-center gap-4 py-2.5">
                <span lang="zh-CN" className="w-20 font-hanserif text-3xl">
                  {w.hanzi}
                </span>
                <span className="flex-1">
                  <Pinyin word={w} />
                  <span className="block text-ink-soft">{w.meaning}</span>
                </span>
                <SpeakButton text={w.hanzi} size="sm" />
              </li>
            ))}
          </ul>
          <p className="mt-5 leading-relaxed">
            {due === 0 ? "พรุ่งนี้หน้าแรกจะชวนทบทวนคำเหล่านี้" : `${due} คำที่ยังไม่แม่น หน้าแรกจะชวนทบทวนอีกครั้งวันนี้${due < WORDS5.length ? " คำที่เหลือจะกลับมาพรุ่งนี้" : ""}`} การเว้นวันแล้วนึกอีกครั้งช่วยให้จำได้นานกว่าท่องรวดเดียว</p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">คำต่อไปมาจาก HSK 1 ซึ่งเป็นระดับแรกของข้อสอบวัดระดับภาษาจีน แอปจะสอนทีละ 5 คำก่อนถามทุกครั้ง</p>
        </Page>
      )}
    </div>
  );
}

function Page({ title, children, action, onNext, disabled }: { title: string; children: ReactNode; action: string; onNext: () => void; disabled?: boolean }) {
  return (
    <>
      <h1 className="mt-3 text-2xl font-bold">{title}</h1>
      <div className="flex flex-1 flex-col justify-center py-5">{children}</div>
      <div className="sticky bottom-0 -mx-5 bg-paper px-5 pb-6 pt-3">
        <button onClick={onNext} disabled={disabled} className="btn-primary w-full py-4 text-lg">
          {action}
        </button>
      </div>
    </>
  );
}

const TONE_ITEMS = [
  { zh: "书", py: "shū", tone: 1 },
  { zh: "大", py: "dà", tone: 4 },
  { zh: "是", py: "shì", tone: 4 },
  { zh: "八", py: "bā", tone: 1 },
];

/** Tone 1 against tone 4: the easiest pair to start with. Works without sound. */
function ToneQuiz({ sound, rate, silent, onDone }: { sound: boolean; rate: number; silent: boolean; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const q = TONE_ITEMS[i];
  const last = i + 1 >= TONE_ITEMS.length;

  useEffect(() => {
    const t = setTimeout(() => speak(q.zh, rate), 300);
    return () => clearTimeout(t);
  }, [q, rate]);

  return (
    <Page
      title="เสียงนี้เรียบหรือตก"
      action={pick === null ? "เลือกเส้นที่ตรงกับเสียง" : last ? "ต่อไป" : "ข้อต่อไป"}
      disabled={pick === null}
      onNext={() => {
        if (last) return onDone();
        setI(i + 1);
        setPick(null);
      }}
    >
      <p className="text-center text-sm text-ink-soft">
        ข้อ {i + 1} จาก {TONE_ITEMS.length} · {silent ? "ดูขีดบนสระ" : "ฟังและดูขีดบนสระ"}
      </p>
      <div className="mt-3 flex items-center justify-center gap-3">
        <span className="text-6xl font-semibold">{q.py}</span>
        <SpeakButton text={q.zh} />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3">
        {[
          { t: 1, l: "สูงเรียบ" },
          { t: 4, l: "ตกจากสูงลงต่ำ" },
        ].map((o) => (
          <button
            key={o.t}
            disabled={pick !== null}
            onClick={() => {
              setPick(o.t);
              (o.t === q.tone ? playCorrect : playWrong)(sound);
            }}
            className={cx("option flex flex-col items-center gap-2 py-5", pick !== null && (o.t === q.tone ? "option-right" : o.t === pick ? "option-wrong" : "opacity-60"))}
          >
            <ToneLine tone={o.t} width={96} />
            {o.l}
          </button>
        ))}
      </div>
      <p className="mt-4 min-h-[3rem] text-center" role="status">
        {pick !== null && (
          <>
            <b className={pick === q.tone ? "text-jade" : "text-bad"}>{pick === q.tone ? "ใช่แล้ว" : "ยังไม่ใช่"}</b> {q.tone === 1 ? "ขีดตรง ¯ คือเสียงสูงเรียบ" : "ขีดเอียงลง ` คือเสียงตก"}
          </>
        )}
      </p>
    </Page>
  );
}

function MoreWords({ onDone }: { onDone: () => void }) {
  const list = WORDS5.slice(1);
  const [i, setI] = useState(0);
  const last = i + 1 >= list.length;
  return (
    <Page title={i < 2 ? "อีกสองคำที่ใช้ทุกวัน" : "ตัวง่ายที่จะลองเขียน"} action={last ? "ลองเขียน" : "คำต่อไป"} onNext={() => (last ? onDone() : setI(i + 1))}>
      <WordCard key={list[i].hanzi} word={list[i]} plain />
    </Page>
  );
}

function WriteTwo({ onWrote, onDone }: { onWrote: (c: string) => void; onDone: () => void }) {
  const plan = [
    { char: "一", guide: "full" as const, th: "หนึ่ง", hint: "ดูขีดหนึ่งครั้ง แล้วลากนิ้วทับเส้นจาง จากซ้ายไปขวา" },
    { char: "人", guide: "full" as const, th: "คน", hint: "สองขีด เริ่มขีดซ้ายก่อน แล้วตามด้วยขีดขวา" },
    { char: "人", guide: "none" as const, th: "คน", hint: "คราวนี้ไม่มีเส้นนำ ลองเขียนเองจากความจำ" },
  ];
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const p = plan[i];
  const last = i + 1 >= plan.length;
  return (
    <Page
      title={p.guide === "none" ? "เขียนเองหนึ่งครั้ง" : `ลากตาม ${p.th}`}
      action={done ? (last ? "ทบทวน 5 คำ" : "ต่อไป") : "ข้ามขั้นนี้"}
      onNext={() => {
        setDone(false);
        if (last) onDone();
        else setI(i + 1);
      }}
    >
      <p className="mb-4 text-center text-ink-soft">{p.hint}</p>
      <div className="flex justify-center">
        <CharPad
          key={i}
          char={p.char}
          size={280}
          guide={p.guide}
          demo={p.guide === "full"}
          onDone={() => {
            onWrote(p.char);
            setDone(true);
          }}
        />
      </div>
      <p className="mt-3 min-h-[1.5rem] text-center font-semibold text-jade" role="status">
        {done && "เขียนครบทุกขีดแล้ว"}
      </p>
    </Page>
  );
}

function Recall({ onDone }: { onDone: (missed: Set<string>) => void }) {
  const { state } = useStore();
  const [queue, setQueue] = useState<Word[]>(() => shuffle(WORDS5));
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const [pick, setPick] = useState<string | null>(null);
  const q = queue[0];
  const options = useMemo(() => shuffle([q, ...shuffle(WORDS5.filter((w) => w !== q)).slice(0, 2)]), [q]);
  return (
    <Page
      title="นึกดูว่าแปลว่าอะไร"
      action={pick === null ? "เลือกคำตอบ" : "ต่อไป"}
      disabled={pick === null}
      onNext={() => {
        // A missed word comes back at the end until it is right.
        const rest = pick === q.hanzi ? queue.slice(1) : [...queue.slice(1), q];
        if (rest.length === 0) return onDone(missed);
        setQueue(rest);
        setPick(null);
      }}
    >
      <div className="flex justify-center" lang="zh-CN">
        {[...q.hanzi].map((c, i) => (
          <span key={i} className={cx("mizige flex h-28 w-28 items-center justify-center font-hanserif text-7xl", i > 0 && "-ml-[1.5px]")}>
            {c}
          </span>
        ))}
      </div>
      <p className="mt-2 flex min-h-[44px] items-center justify-center gap-2 text-lg">
        {pick !== null && (
          <>
            <Pinyin word={q} />
            <SpeakButton text={q.hanzi} size="sm" />
          </>
        )}
      </p>
      <div className="mt-2 grid gap-3">
        {options.map((o) => (
          <button
            key={o.hanzi}
            disabled={pick !== null}
            onClick={() => {
              setPick(o.hanzi);
              const ok = o.hanzi === q.hanzi;
              if (!ok) setMissed(new Set(missed).add(q.hanzi));
              (ok ? playCorrect : playWrong)(state.settings.sound);
              setTimeout(() => speak(q.hanzi, state.settings.rate), 150);
            }}
            className={cx("option", pick !== null && (o === q ? "option-right" : o.hanzi === pick ? "option-wrong" : "opacity-60"))}
          >
            {o.meaning}
          </button>
        ))}
      </div>
    </Page>
  );
}
