"use client";

import { useEffect, useRef, useState } from "react";
import { backupFile, readBackup, saveFile, thaiDate, type Backup } from "@/lib/backup";
import { cleanState } from "@/lib/state";
import { isTaught, useStore, type AppState } from "@/lib/store";
import { Icon } from "./icons";

/** The data from before the first restore, kept for this tab so a reload on the page keeps it too. */
const BEFORE_KEY = "learnii-zh-before-restore";

function keepBefore(s: AppState | null) {
  try {
    if (s) sessionStorage.setItem(BEFORE_KEY, JSON.stringify(s));
    else sessionStorage.removeItem(BEFORE_KEY);
  } catch {
    /* still kept in memory while the page is open */
  }
}

const summary = (s: AppState) => `${Object.values(s.words).filter(isTaught).length} คำ · ${s.xp.toLocaleString("th-TH")} XP`;

export function BackupCard() {
  const { state, today, restore, noteBackup } = useStore();
  const [found, setFound] = useState<Backup | null>(null);
  const [before, setBefore] = useState<AppState | null>(null);
  const [message, setMessage] = useState<{ bad?: boolean; text: string } | null>(null);
  const [safariTab, setSafariTab] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const ask = useRef<HTMLDivElement>(null);

  // Only iOS has `standalone`; false means a normal Safari tab, whose storage may be cleared.
  useEffect(() => setSafariTab((navigator as { standalone?: boolean }).standalone === false), []);
  useEffect(() => {
    if (found) ask.current?.focus();
  }, [found]);

  // Phones may drop the page while the file picker is open. Leaving the page ends the offer.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(BEFORE_KEY);
      if (raw) setBefore(cleanState(JSON.parse(raw)));
    } catch {
      /* nothing to offer */
    }
    return () => {
      if (window.location.pathname !== "/me") keepBefore(null);
    };
  }, []);

  const save = async () => {
    setMessage(null);
    const saved = await saveFile(backupFile({ ...state, lastBackup: today })).catch(() => null);
    if (saved) {
      noteBackup({ lastBackup: today });
      setMessage({ text: "ส่งไฟล์สำรองแล้ว ตรวจดูว่าไฟล์อยู่ในที่ที่หาเจอ" });
    } else if (saved === null) setMessage({ bad: true, text: "บันทึกไฟล์ไม่ได้ ลองอีกครั้ง" });
  };

  const open = async (file: File | undefined) => {
    if (!file) return;
    setMessage(null);
    const b = await readBackup(file);
    setFound(b);
    if (!b) setMessage({ bad: true, text: "ไฟล์นี้ไม่ใช่ไฟล์สำรองของ Learnii ข้อมูลในเครื่องนี้ไม่เปลี่ยน" });
  };

  return (
    <section id="backup" className="mx-4 mt-6 scroll-mt-4">
      <h2 className="mb-2 font-semibold">สำรองความคืบหน้า</h2>
      <div className="card p-4">
        <p className="text-sm leading-relaxed text-ink-soft">ความคืบหน้าอยู่ในเครื่องนี้เท่านั้น เก็บไฟล์สำรองไว้เผื่อเปลี่ยนเครื่องหรือข้อมูลถูกลบ</p>
        <p className="mt-2 text-sm font-medium">{state.lastBackup ? `สำรองล่าสุด ${thaiDate(new Date(state.lastBackup + "T00:00:00"))}` : "ยังไม่เคยสำรอง"}</p>

        {found ? (
          <div ref={ask} tabIndex={-1} role="group" aria-labelledby="restore-ask" className="mt-3 border-t border-line pt-3 outline-none">
            <p id="restore-ask" className="font-semibold">
              แทนที่ข้อมูลในเครื่องนี้ไหม?
            </p>
            <dl className="mt-2 space-y-1 text-sm">
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-ink-soft">ในไฟล์</dt>
                <dd>
                  {summary(found.state)}
                  {found.savedAt !== null && ` · บันทึก ${thaiDate(found.savedAt)}`}
                  {found.skipped > 0 && <span className="block text-bad">มี {found.skipped} คำในไฟล์ที่อ่านไม่ได้ จะไม่ถูกนำเข้า</span>}
                </dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-ink-soft">ในเครื่องนี้</dt>
                <dd>{summary(state)}</dd>
              </div>
            </dl>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => setFound(null)} className="btn-ghost">
                ยกเลิก
              </button>
              <button
                onClick={() => {
                  setFound(null);
                  if (!restore(found.state)) return setMessage({ bad: true, text: "กู้ไม่สำเร็จ เบราว์เซอร์เก็บข้อมูลลงเครื่องไม่ได้ ข้อมูลในเครื่องนี้ไม่เปลี่ยน" });
                  // After several restores, undo still goes back to the learner's own data.
                  if (!before) {
                    setBefore(state);
                    keepBefore(state);
                  }
                  setMessage({ text: "กู้ความคืบหน้าแล้ว" });
                }}
                className="btn-primary"
              >
                แทนที่
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <button onClick={save} className="btn-ghost">
              บันทึกไฟล์สำรอง
            </button>
            <button onClick={() => input.current?.click()} className="btn-ghost">
              กู้จากไฟล์
            </button>
          </div>
        )}
        <input
          ref={input}
          type="file"
          accept=".txt,.json,text/plain,application/json"
          className="hidden"
          aria-label="เลือกไฟล์สำรอง"
          onChange={(e) => {
            void open(e.target.files?.[0]);
            e.target.value = ""; // so the same file can be chosen again
          }}
        />

        <div role="status">{message && <p className={message.bad ? "mt-3 text-sm font-medium text-bad" : "mt-3 text-sm font-medium text-jade"}>{message.text}</p>}</div>

        {before && (
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-2 text-sm">
            <p className="text-ink-soft">
              ข้อมูลก่อนกู้
              <span className="block text-ink">{summary(before)}</span>
            </p>
            <button
              onClick={() => {
                if (!restore(before)) return setMessage({ bad: true, text: "ย้อนกลับไม่สำเร็จ เบราว์เซอร์เก็บข้อมูลลงเครื่องไม่ได้ ลองอีกครั้ง" });
                setFound(null);
                setBefore(null);
                keepBefore(null);
                setMessage({ text: "กลับไปใช้ข้อมูลเดิมแล้ว" });
              }}
              className="min-h-[44px] shrink-0 px-2 font-semibold underline underline-offset-4"
            >
              ย้อนกลับ
            </button>
          </div>
        )}

        {safariTab && (
          <details className="group mt-2 text-sm">
            <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1 font-medium text-sky [&::-webkit-details-marker]:hidden">
              เก็บข้อมูลให้อยู่ได้นานกว่า <Icon name="right" size={15} className="transition-transform group-open:rotate-90" />
            </summary>
            <p className="text-ink-soft">ใช้ผ่านไอคอนบนหน้าจอโฮม ข้อมูลจะอยู่ได้นานกว่าในแท็บ Safari</p>
            <ol className="mt-1 list-decimal space-y-1 pl-5 text-ink-soft">
              <li>บันทึกไฟล์สำรองจากหน้านี้</li>
              <li>แตะแชร์ใน Safari แล้วเลือกเพิ่มไปยังหน้าจอโฮม</li>
              <li>เปิดจากไอคอนใหม่ ไปที่ “ฉัน” แล้วกู้จากไฟล์</li>
            </ol>
          </details>
        )}
      </div>
    </section>
  );
}
