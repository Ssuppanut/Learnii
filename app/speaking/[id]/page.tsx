"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { SPEAK } from "@/lib/content";
import { useStore } from "@/lib/store";
import { speak, speechSupported, createRecognizer, scorePhrase, Recognizer, SpeechScore } from "@/lib/speech";
import { burst } from "@/components/confetti";
import PageHeader from "@/components/PageHeader";
import { MicIcon } from "@/components/icons";

export default function SpeakingDrill() {
  const { id } = useParams<{ id: string }>();
  const item = useMemo(() => SPEAK.flatMap((g) => g.items).find((i) => i.id === id), [id]);
  const { addXP, toast } = useStore();

  const [supported, setSupported] = useState(true);
  const [recording, setRecording] = useState(false);
  const [hint, setHint] = useState("แตะเพื่อเริ่มอัด");
  const [result, setResult] = useState<(SpeechScore & { emoji: string; msg: string }) | null>(null);
  const [selfMode, setSelfMode] = useState(false);
  const recRef = useRef<Recognizer | null>(null);

  useEffect(() => {
    const ok = speechSupported();
    setSupported(ok);
    setHint(ok ? "แตะเพื่อเริ่มอัด" : "แตะเพื่อฝึก (โหมดฟังเสียง)");
  }, []);

  if (!item) {
    return (
      <>
        <PageHeader title="ไม่พบประโยค" back backHref="/speaking" />
        <div className="empty"><div className="big">🤔</div>ไม่พบประโยคนี้</div>
      </>
    );
  }

  const finishScore = (heard: string) => {
    const s = scorePhrase(item.en, heard);
    const emoji = s.score >= 85 ? "🌟" : s.score >= 60 ? "👍" : "💪";
    const msg = s.score >= 85 ? "ออกเสียงชัดมาก!" : s.score >= 60 ? "ดีแล้ว ฝึกอีกนิดจะเป๊ะ" : "ลองพูดช้าลง ทีละคำ";
    setResult({ ...s, emoji, msg });
    if (s.score >= 60) addXP(10);
    if (s.score >= 85) setTimeout(burst, 120);
  };

  const toggleRec = () => {
    if (!supported) {
      setSelfMode(true);
      return;
    }
    if (recording) {
      recRef.current?.stop();
      return;
    }
    setResult(null);
    const rec = createRecognizer(
      (transcript) => finishScore(transcript),
      (err) => setHint(err === "not-allowed" ? "กรุณาอนุญาตไมโครโฟน" : "ลองอีกครั้ง"),
      () => {
        setRecording(false);
        setHint((h) => (h === "กำลังฟัง… พูดได้เลย" ? "แตะเพื่ออัดอีกครั้ง" : h));
      }
    );
    recRef.current = rec;
    if (rec) {
      setRecording(true);
      setHint("กำลังฟัง… พูดได้เลย");
      rec.start();
    }
  };

  const selfDone = () => {
    addXP(10);
    toast("+10 XP เก่งมาก!");
    setSelfMode(false);
  };

  return (
    <>
      <PageHeader title="ฝึกออกเสียง" subtitle="อ่านให้ชัด ทีละคำ" back backHref="/speaking" />

      <div className="card speak-card">
        <div className="eyebrow" style={{ marginBottom: 12 }}>พูดประโยคนี้</div>
        <div className="prompt eng">{item.en}</div>
        <div className="th">{item.th}</div>
        <div style={{ marginTop: 18 }}>
          <button className="listen-btn" onClick={() => speak(item.en)}>🔊 ฟังเสียงต้นแบบ</button>
        </div>
      </div>

      <div className="mic-wrap">
        <button className={`mic${recording ? " rec" : ""}`} onClick={toggleRec} aria-label="อัดเสียง">
          <MicIcon width={32} height={32} />
        </button>
        <div className="mic-hint">{hint}</div>
      </div>

      {selfMode && (
        <div className="card result" style={{ background: "var(--brand-tint)" }}>
          <div style={{ fontWeight: 700, color: "var(--brand-deep)" }}>โหมดฝึกฟัง-ตาม</div>
          <div style={{ fontSize: 13.5, color: "var(--ink-soft)", marginTop: 6 }}>
            อุปกรณ์นี้ยังไม่รองรับการรู้จำเสียง ลองกด “ฟังเสียงต้นแบบ” แล้วพูดตามหลาย ๆ รอบ
          </div>
          <button className="cta" onClick={selfDone} style={{ marginTop: 12 }}>พูดตามแล้ว +10 XP</button>
        </div>
      )}

      {result && (
        <>
          <div className="card result" style={{ background: result.score >= 60 ? "var(--brand-tint)" : "var(--coral-tint)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div className="score-big" style={{ color: result.score >= 60 ? "var(--brand)" : "var(--coral)" }}>
                {result.score}%
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{result.emoji} {result.msg}</div>
                <div className="heard">
                  คุณพูด:{" "}
                  {result.marks.map((m, i) => (
                    <span key={i} className={m.ok ? "w-ok" : "w-no"}>
                      {m.word}{" "}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            <button className="listen-btn" onClick={() => speak(item.en)}>🔊 ฟังต้นแบบ</button>
            <button className="listen-btn ghost" onClick={() => { setResult(null); setHint("แตะเพื่ออัดอีกครั้ง"); }}>
              ลองอีกครั้ง
            </button>
          </div>
        </>
      )}
      <div style={{ height: 8 }} />
    </>
  );
}
