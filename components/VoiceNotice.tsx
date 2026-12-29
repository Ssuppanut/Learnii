"use client";

import { useEffect, useState } from "react";
import { onNoVoice } from "@/lib/speech";
import { Icon } from "./icons";

export const VOICE_HELP = "ค้นหาคำว่า “อ่านออกเสียง” หรือ “Text-to-speech” ในการตั้งค่าของเครื่อง แล้วดาวน์โหลดเสียงภาษาจีน (จีนแผ่นดินใหญ่)";

/** Appears when a listen button is tapped on a device that has no Mandarin voice. */
export function VoiceNotice() {
  const [open, setOpen] = useState(false);
  useEffect(() => onNoVoice(() => setOpen(true)), []);
  if (!open) return null;
  return (
    <div role="alert" className="animate-rise fixed inset-x-3 bottom-24 z-[70] mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-gold bg-surface p-4 text-ink shadow-lg">
      <Icon name="mute" className="mt-0.5 shrink-0 text-gold" />
      <div className="flex-1 text-sm">
        <p className="font-semibold">เครื่องนี้ไม่มีเสียงภาษาจีน จึงฟังไม่ได้</p>
        <p className="mt-1 text-ink-soft">{VOICE_HELP}</p>
      </div>
      <button onClick={() => setOpen(false)} aria-label="ปิด" className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center text-ink-soft">
        <Icon name="x" size={20} />
      </button>
    </div>
  );
}
