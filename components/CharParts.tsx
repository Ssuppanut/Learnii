"use client";

import { useState } from "react";
import { sharing, type CharPartsInfo } from "@/lib/parts";
import type { Word } from "@/lib/words";

const Zh = ({ children }: { children: string }) => (
  <span lang="zh-CN" className="font-hanserif text-2xl">
    {children}
  </span>
);

/**
 * What a character is made of, in up to three lines. With `onOpen`, a part can be tapped to
 * see the other characters that have it.
 */
export function CharParts({ info, showChar, onOpen }: { info: CharPartsInfo; showChar?: boolean; onOpen?: (w: Word) => void }) {
  const [part, setPart] = useState<string | null>(null);
  const items = [...info.meaning.map((m) => ({ part: m.part, text: m.th })), ...(info.sound ? [{ part: info.sound.part, text: info.sound.py }] : [])];
  const main = info.meaning[0];
  const role = info.hint
    ? `วิธีจำ: ${info.hint}`
    : main && info.sound
      ? `${main.part} บอกความหมาย · ${info.sound.part} บอกเสียงคล้าย ๆ`
      : info.sound
        ? "บอกเสียงคล้าย ๆ"
        : `บอกว่าเกี่ยวกับ${main?.th}`;
  const others = part ? sharing(part, info.char) : [];

  return (
    <div className="text-left">
      <p className="flex flex-wrap items-center gap-x-2">
        {showChar && (
          <span lang="zh-CN" className="mr-2 font-hanserif text-4xl">
            {info.char}
          </span>
        )}
        {items.map((x, i) => {
          const body = (
            <>
              <Zh>{x.part}</Zh> <span className="text-sm">{x.text}</span>
            </>
          );
          return (
            <span key={i} className="flex items-center gap-x-2">
              {i > 0 && <span className="text-ink-soft">+</span>}
              {onOpen && sharing(x.part, info.char).length > 0 ? (
                <button onClick={() => setPart(part === x.part ? null : x.part)} aria-expanded={part === x.part} className="min-h-[44px] min-w-[44px] text-left underline decoration-ink-faint decoration-dotted underline-offset-4">
                  {body}
                </button>
              ) : (
                <span>{body}</span>
              )}
            </span>
          );
        })}
      </p>
      <p className="text-sm text-ink-soft">
        <Han text={role} />
      </p>
      {onOpen && part && (
        <div className="mt-1 flex flex-wrap items-center gap-1 text-sm">
          <span className="mr-1">
            ตัวอื่นที่มี <Zh>{part}</Zh>
          </span>
          {others.map((o) => (
            <button key={o.char} onClick={() => onOpen(o.word)} lang="zh-CN" aria-label={`เปิดคำว่า ${o.word.hanzi}`} className="card min-h-[44px] min-w-[44px] px-2 font-hanserif text-2xl">
              {o.char}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Thai text with Chinese characters in it: marks the Chinese for fonts and screen readers. */
export function Han({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\p{Script=Han}+)/u).map((t, i) =>
        i % 2 ? (
          <span key={i} lang="zh-CN" className="font-han text-ink">
            {t}
          </span>
        ) : (
          t
        )
      )}
    </>
  );
}

/** Two characters that are easy to mix up, the same size side by side, and what tells them apart. */
export function LookalikePair({ chars, note }: { chars: string[]; note: string }) {
  return (
    <div>
      <div className="flex flex-wrap gap-2" lang="zh-CN">
        {chars.map((c) => (
          <span key={c} className="mizige flex h-16 w-16 items-center justify-center font-hanserif text-5xl leading-none text-ink">
            {c}
          </span>
        ))}
      </div>
      <p className="mt-2 text-sm leading-relaxed">
        <Han text={note} />
      </p>
    </div>
  );
}
