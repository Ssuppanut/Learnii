"use client";

import { useState } from "react";
import { explainNoVoice, speak, useVoiceStatus } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import { Icon } from "./icons";

export function SpeakButton({ text, size = "md", className, label = "ฟังเสียง" }: { text: string; size?: "sm" | "md" | "lg"; className?: string; label?: string }) {
  const { state } = useStore();
  const voice = useVoiceStatus();
  const [on, setOn] = useState(false);
  const silent = voice === "none";
  const icon = size === "lg" ? 28 : size === "sm" ? 18 : 20;
  return (
    <button
      type="button"
      aria-label={silent ? `${label} (เครื่องนี้ไม่มีเสียงภาษาจีน)` : label}
      onClick={(e) => {
        e.stopPropagation();
        if (silent) return explainNoVoice();
        speak(text, state.settings.rate);
        setOn(true);
        setTimeout(() => setOn(false), 700);
      }}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full transition active:scale-95",
        size === "lg" ? "h-14 w-14" : "h-11 w-11",
        silent ? "text-ink-faint" : size === "sm" ? "text-brand" : "bg-brand-tint text-brand",
        on && "bg-brand-tint",
        className
      )}
    >
      <Icon name={silent ? "mute" : "volume"} size={icon} />
    </button>
  );
}
