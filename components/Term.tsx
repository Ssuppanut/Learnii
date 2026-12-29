import type { ReactNode } from "react";
import { cx } from "@/lib/utils";
import { Icon } from "./icons";
import { ToneLine } from "./ToneLine";

const TERMS: Record<string, { q: string; a: ReactNode }> = {
  hsk: {
    q: "HSK คืออะไร",
    a: "HSK คือข้อสอบวัดระดับภาษาจีนที่ใช้ทั่วโลก ระดับ 1 ง่ายที่สุด แอปนี้มีคำพื้นฐานของระดับ 1 และ 2 ถ้าเพิ่งเริ่ม เลือก HSK 1",
  },
  pinyin: {
    q: "พินอินคืออะไร",
    a: (
      <>
        พินอินคือคำอ่านภาษาจีนที่เขียนด้วยอักษรอังกฤษ เช่น <span lang="zh-CN">好</span> อ่านว่า hǎo ขีดเล็ก ๆ บนสระบอกวรรณยุกต์ คือเสียงสูงต่ำของพยางค์นั้น
      </>
    ),
  },
  tone: {
    q: "วรรณยุกต์จีนมีกี่เสียง",
    a: (
      <>
        มี 4 เสียง กับเสียงเบาอีกหนึ่ง เส้นด้านล่างคือระดับเสียงจากต้นถึงท้ายพยางค์ ยิ่งอยู่สูงเสียงยิ่งสูง
        <span className="mt-2 grid grid-cols-4 gap-2 text-center">
          {[
            [1, "mā", "สูงเรียบ"],
            [2, "má", "ขึ้น"],
            [3, "mǎ", "ต่ำ"],
            [4, "mà", "ตก"],
          ].map(([t, py, th]) => (
            <span key={t} className="flex flex-col items-center">
              <ToneLine tone={t as number} />
              <span className="font-semibold text-ink">{py}</span>
              <span>{th}</span>
            </span>
          ))}
        </span>
      </>
    ),
  },
};

/** A tappable explanation, placed where the learner first meets the term. */
export function Term({ name, className }: { name: "hsk" | "pinyin" | "tone"; className?: string }) {
  const t = TERMS[name];
  return (
    <details className={cx("group text-sm text-ink-soft", className)}>
      <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1 font-medium text-sky [&::-webkit-details-marker]:hidden">
        {t.q}
        <Icon name="right" size={15} className="transition-transform group-open:rotate-90" />
      </summary>
      <div className="pb-2 leading-relaxed">{t.a}</div>
    </details>
  );
}
