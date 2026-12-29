"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SOUND_LESSONS, type SoundLesson } from "@/lib/data/sounds";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { useBackGuard } from "@/lib/useBackGuard";
import { useTapGuard } from "@/lib/useTapGuard";
import { cx } from "@/lib/utils";
import { WORD_MAP } from "@/lib/words";
import { Icon } from "./icons";
import { Page } from "./LessonPage";
import { SpeakButton } from "./SpeakButton";
import { Term } from "./Term";

/** The list, or one lesson when the address has its id. */
export function SoundLessons({ id }: { id: string | null }) {
  const { ready } = useStore();
  if (!ready) return <div className="min-h-dvh" aria-busy="true" />;
  const lesson = SOUND_LESSONS.find((l) => l.id === id);
  return lesson ? <Run key={lesson.id} lesson={lesson} /> : <List />;
}

function List() {
  const { state } = useStore();
  return (
    <div className="px-4 pb-8">
      <div className="py-2">
        <Link href="/lessons" className="-ml-2 inline-flex min-h-[44px] items-center gap-1 px-2 text-ink-soft">
          <Icon name="left" /> บทเรียน
        </Link>
      </div>
      <h1 className="text-2xl font-bold">อ่านพินอินให้ถูก</h1>
      <p className="mt-1 text-ink-soft">พินอินใช้ตัวอังกฤษ แต่หลายตัวไม่ได้อ่านแบบอังกฤษ รู้กฎ 4 ข้อนี้แล้วจะอ่านคำใหม่เองได้มากขึ้น</p>
      <Term name="pinyin" />
      <ol className="mt-2 divide-y divide-line border-y border-line">
        {SOUND_LESSONS.map((l) => (
          <li key={l.id}>
            <Link href={`/sounds?id=${l.id}`} className="flex min-h-[64px] items-center gap-3 py-3">
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">{l.title}</span>
                <span className="block text-sm text-ink-soft">{l.remember}</span>
              </span>
              {l.id in state.sounds && <span className="shrink-0 text-sm font-medium text-jade">เรียนแล้ว</span>}
              <Icon name="right" size={18} className="shrink-0 text-ink-faint" />
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">z c s, zh ch sh และ j q x ไม่มีเสียงไทยที่ตรงกัน แอปจึงยังไม่สอนแยกเสียงเหล่านี้</p>
    </div>
  );
}

/** Pinyin with the letters being taught bold and underlined: "q[ù]". */
function Marked({ py }: { py: string }) {
  return (
    <>
      {py.split(/[[\]]/).map((t, i) =>
        i % 2 ? (
          <b key={i} className="font-bold text-brand underline decoration-2 underline-offset-4">
            {t}
          </b>
        ) : (
          t
        )
      )}
    </>
  );
}

function Run({ lesson }: { lesson: SoundLesson }) {
  const router = useRouter();
  const { state, finishGame, finishSound } = useStore();
  /** -1 = the rule, then one per question, then the end. */
  const [i, setI] = useState(-1);
  const [pick, setPick] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const total = lesson.questions.length;
  const q = lesson.questions[i];
  const end = i >= total;
  const ignoreEarlyTaps = useTapGuard(end);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [i]);
  // Back during the questions returns to the rule.
  useBackGuard(i >= 0 && !end, () => {
    setI(-1);
    setPick(null);
    setRight(0);
  });

  const next = () => {
    if (i + 1 >= total) {
      if (!(lesson.id in state.sounds)) finishGame("sound", 10, 0);
      finishSound(lesson.id, right);
      playFinish(state.settings.sound);
    }
    setI(i + 1);
    setPick(null);
  };

  return (
    <div onClickCapture={ignoreEarlyTaps} className="flex min-h-dvh flex-col px-5">
      <div className="flex items-center gap-3 py-2">
        <button onClick={() => router.push("/lessons")} aria-label="ออกจากบทอ่านพินอิน" className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-soft">
          <Icon name="x" size={24} />
        </button>
        <p className="flex-1 truncate font-semibold text-ink-soft">อ่านพินอิน</p>
        {q && (
          <p className="text-sm text-ink-soft">
            ข้อ {i + 1} จาก {total}
          </p>
        )}
      </div>

      {i === -1 && (
        <Page title={lesson.title} action="ลองตอบ 4 ข้อ" onNext={next}>
          <ul className="space-y-3 text-lg leading-relaxed">
            {lesson.rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          {lesson.groups.map((g) => (
            <section key={g.label} className="mt-6">
              <h2 className="border-b border-line pb-1 text-sm font-semibold text-ink-soft">{g.label}</h2>
              <ul className="divide-y divide-line">
                {g.items.map((x) => (
                  <li key={x.zh} className="flex items-center gap-3 py-1.5">
                    <span className="w-28 shrink-0 text-2xl">
                      <Marked py={x.py} />
                    </span>
                    <span lang="zh-CN" className="w-16 shrink-0 font-hanserif text-2xl">
                      {x.zh}
                    </span>
                    <span className="min-w-0 flex-1 text-sm text-ink-soft">{WORD_MAP.get(x.zh)?.meaning}</span>
                    <SpeakButton text={x.zh} size="sm" label={`ฟัง ${x.zh}`} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </Page>
      )}

      {q && (
        <Page title={q.ask} action={pick === null ? "เลือกคำตอบ" : i + 1 >= total ? "ดูสรุป" : "ข้อต่อไป"} disabled={pick === null} onNext={next}>
          <p className="text-center text-6xl font-medium">
            <Marked py={q.py} />
          </p>
          <p className="mt-3 text-center text-ink-soft">
            <span lang="zh-CN" className="font-hanserif text-2xl text-ink">
              {q.zh}
            </span>{" "}
            {WORD_MAP.get(q.zh)?.meaning}
          </p>
          <div className={cx("mt-8 grid gap-3", q.options.length === 2 ? "grid-cols-2" : "grid-cols-3")}>
            {q.options.map((o, k) => (
              <button
                key={o}
                disabled={pick !== null}
                onClick={() => {
                  setPick(k);
                  if (k === q.answer) setRight(right + 1);
                  (k === q.answer ? playCorrect : playWrong)(state.settings.sound);
                }}
                className={cx("option min-h-[64px] text-center text-xl", pick !== null && (k === q.answer ? "option-right" : k === pick ? "option-wrong" : "opacity-60"))}
              >
                {o}
              </button>
            ))}
          </div>
          <p className="mt-4 min-h-[3.5rem] text-center leading-relaxed" role="status">
            {pick !== null && (
              <>
                <b className={pick === q.answer ? "text-jade" : "text-bad"}>{pick === q.answer ? "ใช่แล้ว" : "ยังไม่ใช่"}</b> {q.why}
              </>
            )}
          </p>
        </Page>
      )}

      {end && (
        <Page title="จำข้อเดียว" action="กลับไปบทเรียน" onNext={() => router.push("/lessons")}>
          <p className="border-y-2 border-brand py-6 text-center text-2xl font-semibold leading-relaxed">{lesson.remember}</p>
          <p className="mt-5 text-center text-ink-soft">
            ตอบถูก {right} จาก {total} ข้อ
          </p>
          <p className="mt-8 text-sm leading-relaxed text-ink-soft">z c s, zh ch sh และ j q x ไม่มีเสียงไทยที่ตรงกัน แอปจึงยังไม่สอนแยกเสียงเหล่านี้</p>
        </Page>
      )}
    </div>
  );
}
