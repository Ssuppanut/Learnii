"use client";

import { speak } from "@/lib/speech";

export default function TtsButton({
  text,
  className = "tts",
  label = "🔊",
  style,
}: {
  text: string;
  className?: string;
  label?: string;
  style?: React.CSSProperties;
}) {
  return (
    <button
      type="button"
      className={className}
      style={style}
      onClick={(e) => {
        e.stopPropagation();
        speak(text);
      }}
      aria-label="ฟังเสียง"
    >
      {label}
    </button>
  );
}
