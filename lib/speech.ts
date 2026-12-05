// Text-to-speech using the browser's built-in Chinese voice (works offline on most phones).

let cachedVoice: SpeechSynthesisVoice | null | undefined;

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const zh = voices.filter((v) => /^zh(-|_)?(CN|Hans)?/i.test(v.lang) || /chinese|mandarin|普通话|中文/i.test(v.name));
  const mainland = zh.filter((v) => /CN|Hans/i.test(v.lang));
  const preferred = [...mainland, ...zh].find((v) => /natural|premium|enhanced|google|tingting|xiaoxiao/i.test(v.name));
  return preferred ?? mainland[0] ?? zh[0] ?? null;
}

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speak(text: string, rate = 0.85): void {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  if (cachedVoice === undefined || cachedVoice === null) cachedVoice = pickVoice();
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  u.rate = rate;
  if (cachedVoice) u.voice = cachedVoice;
  synth.speak(u);
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = pickVoice();
  };
}
