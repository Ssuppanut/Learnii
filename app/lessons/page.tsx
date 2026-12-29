"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef } from "react";
import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import { Term } from "@/components/Term";
import { SOUND_LESSONS } from "@/lib/data/sounds";
import { LESSONS, LESSON_PARTS, lessonDone, newWords, nextLesson, type Lesson } from "@/lib/lessons";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";

export default function LessonsPage() {
  const { state, ready } = useStore();
  const next = ready ? nextLesson(state) : undefined;
  const nextRow = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (next && next.n > 3) nextRow.current?.scrollIntoView({ block: "center" });
    // Only when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (!ready) return <div className="min-h-dvh" aria-busy="true" />;
  const done = LESSONS.filter((l) => lessonDone(l, state)).length;

  return (
    <div className="pb-6">
      <PageHeader title="บทเรียน" />
      <div className="px-4">
        <p className="text-ink-soft">
          เรียนแล้ว {done} จาก {LESSONS.length} บท เปิดบทไหนก่อนก็ได้
        </p>
        <Term name="hsk" />
      </div>
      {LESSON_PARTS.map((p) => (
        <section key={p.from} className="mt-5 px-4">
          <h2 className="flex items-baseline justify-between border-b border-line pb-2 font-bold">
            {p.title}
            <span className="text-sm font-normal text-ink-soft">HSK {p.to <= 30 ? 1 : 2}</span>
          </h2>
          <ul className="divide-y divide-line">
            {LESSONS.slice(p.from - 1, p.to).map((l) => (
              <Fragment key={l.n}>
                <li ref={l === next ? nextRow : undefined}>
                  <Row lesson={l} left={newWords(l, state).length} next={l === next} />
                </li>
                {SOUND_LESSONS.filter((s) => s.after === l.n).map((s) => (
                  <li key={s.id}>
                    <Link href={`/sounds?id=${s.id}`} className="flex min-h-[56px] items-center gap-4 py-2">
                      <span className="flex w-12 shrink-0 justify-center text-ink-soft">
                        <Icon name="tone" size={22} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{s.title}</span>
                        <span className="block text-sm text-ink-soft">อ่านพินอิน ราว 2 นาที ข้ามได้</span>
                      </span>
                      {s.id in state.sounds && <span className="text-sm font-medium text-jade">เรียนแล้ว</span>}
                    </Link>
                  </li>
                ))}
              </Fragment>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Row({ lesson: l, left, next }: { lesson: Lesson; left: number; next: boolean }) {
  const done = left === 0;
  return (
    <Link href={`/lesson?id=${l.n}`} className={cx("flex items-center gap-4 py-2.5", next && "-mx-2 my-2 rounded-xl border-2 border-brand px-[6px]")}>
      <span lang="zh-CN" aria-hidden className={cx("mizige flex h-12 w-12 shrink-0 items-center justify-center font-hanserif text-3xl leading-none", !done && !next && "text-ink-soft")}>
        {l.words[0].hanzi[0]}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cx("block font-semibold", !done && !next && "text-ink-soft")}>
          {l.n}. {l.title}
        </span>
        <span lang="zh-CN" className="block truncate font-han text-ink-soft">
          {l.words.map((w) => w.hanzi).join(" ")}
        </span>
      </span>
      <span className={cx("shrink-0 text-sm", done ? "font-medium text-jade" : next ? "font-semibold text-brand" : "text-ink-soft")}>
        {done ? "เรียนแล้ว" : next ? "ต่อไป" : left < l.words.length ? `เหลือ ${left} คำ` : ""}
      </span>
    </Link>
  );
}
