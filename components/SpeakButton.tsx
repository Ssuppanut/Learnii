"use client";

import { useState } from "react";
import { speak } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import { Icon } from "./icons";

export function SpeakButton({ text, size = "md", className, label = "ฟังเสียง" }: { text: string; size?: "sm" | "md" | "lg"; className?: string; label?: string }) {
  const { state } = useStore();
  const [on, setOn] = useState(false);
  const dims = size === "lg" ? "h-14 w-14" : size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const icon = size === "lg" ? 28 : size === "sm" ? 16 : 20;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        speak(text, state.settings.rate);
        setOn(true);
        setTimeout(() => setOn(false), 700);
      }}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand transition active:scale-95",
        on && "ring-4 ring-brand/20",
        dims,
        className
      )}
    >
      <Icon name="volume" size={icon} />
    </button>
  );
}
