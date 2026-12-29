// Text-to-speech using the browser's built-in Mandarin voice (works offline on most phones).
import { useEffect, useState } from "react";

/** "none" = the device has voices, or finished loading, but nothing that reads Mandarin. */
export type VoiceStatus = "loading" | "ok" | "none";

const supported = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Cantonese voices (zh-HK, yue) would teach the wrong sounds, so they don't count. */
function isMandarin(v: SpeechSynthesisVoice): boolean {
  if (/HK|Hant-HK|yue|MO$/i.test(v.lang) || /cantonese|粤|粵/i.test(v.name)) return false;
  return /^(zh|cmn)/i.test(v.lang) || /chinese|mandarin|普通话|中文/i.test(v.name);
}

function pickVoice(): SpeechSynthesisVoice | null {
  if (!supported()) return null;
  const zh = window.speechSynthesis.getVoices().filter(isMandarin);
  const mainland = zh.filter((v) => /CN|Hans/i.test(v.lang));
  const preferred = [...mainland, ...zh].find((v) => /natural|premium|enhanced|google|tingting|xiaoxiao/i.test(v.name));
  return preferred ?? mainland[0] ?? zh[0] ?? null;
}

let status: VoiceStatus = "loading";
const listeners = new Set<(s: VoiceStatus) => void>();

function setStatus(next: VoiceStatus) {
  if (next === status) return;
  status = next;
  listeners.forEach((fn) => fn(next));
}

function check(final: boolean) {
  if (pickVoice()) setStatus("ok");
  else if (final || window.speechSynthesis.getVoices().length > 0) setStatus("none");
}

if (typeof window !== "undefined") {
  if (!supported()) status = "none";
  else {
    window.speechSynthesis.addEventListener?.("voiceschanged", () => check(false));
    check(false);
    // Some browsers fill the list late, some never fire the event.
    setTimeout(() => check(true), 2000);
  }
}

export function useVoiceStatus(): VoiceStatus {
  const [s, setS] = useState<VoiceStatus>("loading");
  useEffect(() => {
    setS(status);
    listeners.add(setS);
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s;
}

export function speak(text: string, rate = 0.85): void {
  if (!supported()) return;
  const voice = pickVoice();
  // Without a Mandarin voice the device would stay silent or read it in another language.
  if (!voice && status === "none") return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  u.rate = rate;
  if (voice) u.voice = voice;
  synth.speak(u);
}

const NO_VOICE = "learnii-no-voice";

/** Tell the learner why nothing was heard (shown by <VoiceNotice/>). */
export function explainNoVoice(): void {
  window.dispatchEvent(new Event(NO_VOICE));
}

export function onNoVoice(fn: () => void): () => void {
  window.addEventListener(NO_VOICE, fn);
  return () => window.removeEventListener(NO_VOICE, fn);
}
