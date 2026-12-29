"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import { WordRow } from "@/components/WordRow";
import { WordSheet } from "@/components/WordSheet";
import { reviewWords } from "@/lib/games";
import { MASTERED_BOX, useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import { WORD_MAP, type Word } from "@/lib/words";

type Tab = "saved" | "review";

export default function NotebookPage() {
  const { state, ready } = useStore();
  const [tab, setTab] = useState<Tab>("saved");
  const [open, setOpen] = useState<Word | null>(null);

  const saved = state.notebook.map((h) => WORD_MAP.get(h)).filter((w): w is Word => !!w);
  const review = ready ? reviewWords(state) : [];
  const list = tab === "saved" ? saved : review;
  const masteredSaved = saved.filter((w) => (state.words[w.hanzi]?.box ?? 0) >= MASTERED_BOX).length;

  return (
    <div>
      <PageHeader title="สมุดคำ" />
      <div className="flex gap-2 px-4">
        <button onClick={() => setTab("saved")} className={cx("chip", tab === "saved" && "chip-on")}>
          คำที่บันทึก ({saved.length})
        </button>
        <button onClick={() => setTab("review")} className={cx("chip", tab === "review" && "chip-on")}>
          ต้องทบทวน ({review.length})
        </button>
      </div>

      {list.length > 0 && (
        <div className="mx-4 mt-4 grid grid-cols-2 gap-2">
          <Link href={`/games/flashcards?source=${tab === "saved" ? "notebook" : "review"}`} className="btn-primary text-sm">
            <Icon name="cards" size={18} /> ทบทวนด้วยบัตรคำ
          </Link>
          <Link href={`/games/meaning?source=${tab === "saved" ? "notebook" : "review"}`} className="btn-ghost text-sm">
            <Icon name="game" size={18} /> เล่นเกม
          </Link>
        </div>
      )}

      {tab === "saved" && saved.length > 0 && (
        <p className="px-4 pt-3 text-xs text-ink-soft">
          จำได้แล้ว {masteredSaved} จาก {saved.length} คำ
        </p>
      )}

      {list.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <Icon name={tab === "saved" ? "bookmark" : "check"} size={44} className="mx-auto text-ink-faint" />
          {tab === "saved" ? (
            <>
              <p className="mt-4 font-semibold">ยังไม่มีคำในสมุด</p>
              <p className="mt-1 text-sm text-ink-soft">แตะ <Icon name="bookmark" size={18} className="inline align-text-bottom text-ink" /> ข้างคำในพจนานุกรมหรือหลังจบเกม เพื่อเก็บคำที่อยากฝึก</p>
              <Link href="/dictionary" className="btn-ghost mt-5 text-sm">
                ไปที่พจนานุกรม
              </Link>
            </>
          ) : (
            <>
              <p className="mt-4 font-semibold">ไม่มีคำที่ต้องทบทวนตอนนี้</p>
              <p className="mt-1 text-sm text-ink-soft">คำที่ถึงรอบทบทวนจะขึ้นที่นี่ คำที่ตอบผิดจะกลับมาภายในหนึ่งวัน</p>
            </>
          )}
        </div>
      ) : (
        <ul className="mx-4 mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {list.map((w) => (
            <WordRow key={w.hanzi} word={w} onOpen={setOpen} />
          ))}
        </ul>
      )}

      <WordSheet word={open} onClose={() => setOpen(null)} />
    </div>
  );
}
