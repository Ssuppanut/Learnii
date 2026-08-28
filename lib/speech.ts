// Web Speech API helpers (client-only).

export function speechSupported(): boolean {
  if (typeof window === "undefined") return false;
  return "webkitSpeechRecognition" in window || "SpeechRecognition" in window;
}

export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speak(text: string) {
  if (!ttsSupported()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.92;
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((v) => /en(-|_)?US/i.test(v.lang) || /English/i.test(v.name));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

// normalize a phrase to comparable word tokens
export function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export interface SpeechScore {
  score: number; // 0..100
  marks: { word: string; ok: boolean }[];
}

export function scorePhrase(target: string, heard: string): SpeechScore {
  const t = tokens(target);
  const hset = new Set(tokens(heard));
  let hit = 0;
  const marks = t.map((word) => {
    const ok = hset.has(word);
    if (ok) hit++;
    return { word, ok };
  });
  return { score: t.length ? Math.round((hit / t.length) * 100) : 0, marks };
}

type SR = typeof window & {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
};

export interface Recognizer {
  start: () => void;
  stop: () => void;
}

export function createRecognizer(
  onResult: (transcript: string) => void,
  onError: (err: string) => void,
  onEnd: () => void
): Recognizer | null {
  if (!speechSupported()) return null;
  const w = window as SR;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  const rec = new Ctor();
  rec.lang = "en-US";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.onresult = (e: any) => onResult(e.results[0][0].transcript);
  rec.onerror = (e: any) => onError(e.error || "error");
  rec.onend = () => onEnd();
  return {
    start: () => {
      try {
        rec.start();
      } catch {
        /* already started */
      }
    },
    stop: () => rec.stop(),
  };
}
