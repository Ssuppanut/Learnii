"use client";

import { useEffect, useRef, useState } from "react";
import { MASTERED_BOX, useStore } from "@/lib/store";
import { TONE_NAMES, toneNote } from "@/lib/pinyin";
import { useBackGuard } from "@/lib/useBackGuard";
import { charTones, relatedWords, sentencesWith, type Word } from "@/lib/words";
import { cx } from "@/lib/utils";
import { lookalikesOf, sharing, wordParts } from "@/lib/parts";
import { CharParts, Han, LookalikePair } from "./CharParts";
import { Hanzi, Pinyin } from "./Hanzi";
import { Icon } from "./icons";
import { SpeakButton } from "./SpeakButton";
import { StrokeChar } from "./StrokeOrder";
import { Term } from "./Term";
import { ToneLine } from "./ToneLine";

export function WordSheet({ word, onClose }: { word: Word | null; onClose: () => void }) {
  const [current, setCurrent] = useState<Word | null>(word);
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const { state, toggleNotebook, inNotebook, addRecent } = useStore();

  useEffect(() => setCurrent(word), [word]);
  useEffect(() => {
    if (current) addRecent(current.hanzi);
  }, [current, addRecent]);
  useEffect(() => {
    if (!word) return;
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab" || !panel.current) return;
      // Keep Tab inside the sheet.
      const items = panel.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], summary");
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey ? at === first || at === panel.current : at === last) {
        e.preventDefault();
        (e.shiftKey ? last : first)?.focus();
      } else if (!panel.current.contains(at)) {
        e.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      opener?.focus?.({ preventScroll: true });
    };
  }, [word]);
  // On opening, and on moving to a related word: start from the top of the sheet.
  const shown = word && current ? current.hanzi : null;
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
    panel.current?.focus({ preventScroll: true });
  }, [shown]);
  useBackGuard(!!word, onClose);

  if (!word || !current) return null;
  const w = current;
  const saved = inNotebook(w.hanzi);
  const stat = state.words[w.hanzi];
  const examples = sentencesWith(w.hanzi).slice(0, 4);
  const related = relatedWords(w);
  const note = toneNote(w.hanzi, w.syllables);
  const chars = Array.from(new Set(w.hanzi.split("")));
  const parts = wordParts(w);
  const shared = parts.some((p) => [...p.meaning, ...(p.sound ? [p.sound] : [])].some((x) => sharing(x.part, p.char).length > 0));
  const alike = Array.from(new Set(chars.flatMap((c) => lookalikesOf(c) ?? [])));

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose} role="dialog" aria-modal="true" aria-label={`คำว่า ${w.hanzi}`}>
      <div
        ref={panel}
        tabIndex={-1}
        className="animate-rise max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-paper pb-8 outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between bg-paper px-4 pb-2 pt-3 backdrop-blur">
          <span className="rounded-full bg-gold-tint px-2.5 py-1 text-xs font-semibold text-gold">HSK {w.level}</span>
          <div className="mx-auto h-1.5 w-10 rounded-full bg-line" />
          <button onClick={onClose} aria-label="ปิด" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-soft hover:bg-surface-2">
            <Icon name="x" />
          </button>
        </div>

        <section className="px-5 pt-2 text-center">
          <Hanzi word={w} pinyin={false} serif className="text-7xl leading-none" />
          <div className="mt-3 flex items-center justify-center gap-3">
            <Pinyin word={w} className="text-2xl" />
            <SpeakButton text={w.hanzi} />
          </div>
          <p className="mt-3 text-lg font-semibold">{w.meaning}</p>
          <div className="mt-4 flex justify-center gap-2">
            <button onClick={() => toggleNotebook(w.hanzi)} className={cx("btn py-2 text-sm", saved ? "border border-brand bg-brand-tint text-brand" : "border border-line bg-surface")}>
              <Icon name="bookmark" size={18} />
              {saved ? "อยู่ในสมุดคำแล้ว" : "เพิ่มลงสมุดคำ"}
            </button>
          </div>
          {stat && (
            <p className="mt-3 text-xs text-ink-soft">
              ตอบถูก {stat.right} · ผิด {stat.wrong} ·{" "}
              {stat.box >= MASTERED_BOX ? "จำได้แล้ว" : `ระดับความจำ ${stat.box}/${MASTERED_BOX}`}
            </p>
          )}
        </section>

        {parts.length > 0 && (
          <section className="mt-6 px-4">
            <h3 className="mb-1 text-sm font-semibold text-ink-soft">ในตัวนี้มีอะไร</h3>
            <div className="divide-y divide-line">
              {parts.map((p) => (
                <div key={w.hanzi + p.char} className="py-2">
                  <CharParts info={p} showChar={w.hanzi.length > 1} onOpen={setCurrent} />
                </div>
              ))}
            </div>
            <p className="text-xs text-ink-soft">ช่วยให้จำง่าย ไม่ใช่ประวัติของตัวอักษรเสมอไป{shared && " แตะส่วนที่ขีดเส้นใต้เพื่อดูตัวอื่นที่มีส่วนเดียวกัน"}</p>
          </section>
        )}

        {alike.length > 0 && (
          <section className="mt-6 px-4">
            <h3 className="mb-2 text-sm font-semibold text-ink-soft">อย่าสับสนกับ</h3>
            <div className="space-y-4">
              {alike.map((g) => (
                <LookalikePair key={g.note} chars={[...g.chars].sort((a, b) => Number(chars.includes(b)) - Number(chars.includes(a)))} note={g.note} />
              ))}
            </div>
          </section>
        )}

        <section className="mt-6 px-4">
          <h3 className="mb-2 text-sm font-semibold text-ink-soft">เสียงแต่ละพยางค์</h3>
          <div className="flex flex-wrap gap-2">
            {charTones(w).map((p, i) => (
              <div key={i} className="card flex items-center gap-2 px-3 py-2">
                <span className="font-han text-2xl" lang="zh-CN" style={{ color: `var(--tone-${p.tone})` }}>
                  {p.char}
                </span>
                <span className="text-sm">
                  <span className="font-semibold" style={{ color: `var(--tone-${p.tone})` }}>
                    {p.syllable}
                  </span>
                  <span className="block text-xs text-ink-soft">{p.syllable === "r" ? "ม้วนลิ้นต่อท้ายพยางค์ก่อนหน้า" : TONE_NAMES[p.tone]}</span>
                </span>
                {p.syllable !== "r" && <ToneLine tone={p.tone} />}
              </div>
            ))}
          </div>
          {note && <p className="mt-2 text-sm text-ink-soft"><Han text={note} /></p>}
          <Term name="tone" />
        </section>

        <section className="mt-6 px-4">
          <h3 className="mb-2 text-sm font-semibold text-ink-soft">ลำดับการเขียน</h3>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {chars.map((c, i) => (
              <StrokeChar key={w.hanzi + c} char={c} autoPlay={i === 0} size={chars.length > 2 ? 104 : 128} />
            ))}
          </div>
        </section>

        {examples.length > 0 && (
          <section className="mt-6 px-4">
            <h3 className="mb-2 text-sm font-semibold text-ink-soft">ตัวอย่างประโยค</h3>
            <ul className="space-y-2">
              {examples.map((s) => (
                <li key={s.id} className="card flex items-start gap-3 p-3">
                  <div className="flex-1">
                    <p className="font-han text-lg" lang="zh-CN">
                      {s.tokens.map((t, i) => (
                        <span key={i} className={t === w.hanzi || (w.hanzi.length > 1 && t.includes(w.hanzi)) ? "font-bold text-brand" : undefined}>
                          {t}
                        </span>
                      ))}
                    </p>
                    <p className="text-sm text-ink-soft">{s.pinyin}</p>
                    <p className="text-sm">{s.meaning}</p>
                  </div>
                  <SpeakButton text={s.text} size="sm" />
                </li>
              ))}
            </ul>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-6 px-4">
            <h3 className="mb-2 text-sm font-semibold text-ink-soft">คำที่มีตัวอักษรเดียวกัน</h3>
            <div className="grid grid-cols-2 gap-2">
              {related.map((r) => (
                <button key={r.hanzi} onClick={() => setCurrent(r)} className="card px-3 py-2 text-left hover:bg-surface-2">
                  <span className="font-han text-lg" lang="zh-CN">{r.hanzi}</span> <span className="text-xs text-ink-soft">{r.pinyin}</span>
                  <span className="block truncate text-xs text-ink-soft">{r.meaning}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
