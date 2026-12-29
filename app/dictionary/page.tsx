"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import { Term } from "@/components/Term";
import { WordRow } from "@/components/WordRow";
import { WordSheet } from "@/components/WordSheet";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import { WORDS, WORD_MAP, searchWords, type Word } from "@/lib/words";

type Filter = "all" | 1 | 2;

export default function DictionaryPage() {
  const { state, clearRecent } = useStore();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<Word | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const lv = params.get("level");
    if (lv === "1" || lv === "2") setFilter(Number(lv) as 1 | 2);
    const w = params.get("w");
    if (w && WORD_MAP.has(w)) setOpen(WORD_MAP.get(w)!);
  }, []);

  const results = useMemo(() => {
    const list = q.trim() ? searchWords(q) : WORDS;
    return filter === "all" ? list : list.filter((w) => w.level === filter);
  }, [q, filter]);

  const recent = state.recent.map((h) => WORD_MAP.get(h)).filter((w): w is Word => !!w);

  return (
    <div>
      <PageHeader title="พจนานุกรม" />
      <div className="sticky top-0 z-20 bg-paper px-4 pb-3 pt-1 backdrop-blur">
        <label className="card flex min-h-[48px] items-center gap-2 pl-3 focus-within:border-brand">
          <Icon name="search" className="text-ink-faint" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ค้นหา: 你好, nihao, ni3hao3, สวัสดี"
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-soft"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="search"
            aria-label="ค้นหาคำศัพท์"
          />
          {q && (
            <button onClick={() => { setQ(""); input.current?.focus(); }} aria-label="ล้างคำค้น" className="flex h-11 w-11 items-center justify-center text-ink-soft">
              <Icon name="x" size={18} />
            </button>
          )}
        </label>
        <div className="mt-3 flex gap-2">
          {(["all", 1, 2] as Filter[]).map((f) => (
            <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={cx("chip", filter === f && "chip-on")}>
              {f === "all" ? "ทั้งหมด" : `HSK ${f}`}
            </button>
          ))}
          <span className="ml-auto self-center text-sm text-ink-soft">{results.length} คำ</span>
        </div>
      </div>

      {!q && (
        <div className="flex flex-wrap gap-x-5 px-4">
          <Term name="hsk" />
          <Term name="pinyin" />
        </div>
      )}

      {!q && recent.length > 0 && (
        <section className="px-4 pb-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink-soft">ดูล่าสุด</h2>
            <button onClick={clearRecent} className="-mr-2 min-h-[44px] min-w-[44px] px-2 text-sm text-ink-soft">
              ล้าง
            </button>
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {recent.map((w) => (
              <button key={w.hanzi} onClick={() => setOpen(w)} lang="zh-CN" className="card min-h-[44px] min-w-[44px] shrink-0 px-3 font-han text-lg">
                {w.hanzi}
              </button>
            ))}
          </div>
        </section>
      )}

      {results.length === 0 ? (
        <div className="px-6 py-16 text-center text-ink-soft">
          <p className="font-semibold text-ink">ไม่พบคำว่า “{q}”</p>
          <p className="mt-1 text-sm">ลองพิมพ์พินอินไม่ใส่วรรณยุกต์ เช่น “xuexi” หรือความหมายภาษาไทย</p>
        </div>
      ) : (
        <ul className="mx-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {results.map((w) => (
            <WordRow key={w.hanzi} word={w} onOpen={setOpen} />
          ))}
        </ul>
      )}

      <WordSheet word={open} onClose={() => setOpen(null)} />
    </div>
  );
}
