"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { VOCAB } from "@/lib/content";
import { useStore } from "@/lib/store";
import { speak } from "@/lib/speech";
import PageHeader from "@/components/PageHeader";
import { ChevronRight } from "@/components/icons";

type Mode = "due" | "all";

export default function VocabPage() {
  const { state, ready, gradeVocab } = useStore();
  const [mode, setMode] = useState<Mode>("due");
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const queue = useMemo(() => {
    if (mode === "all") return VOCAB;
    return VOCAB.filter((v) => (state.mastered[v.id] || 0) < 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, state.mastered, ready]);

  // keep index in range when queue shrinks
  useEffect(() => {
    if (idx >= queue.length) setIdx(0);
  }, [queue.length, idx]);

  const grade = (good: boolean) => {
    const v = queue[idx];
    if (!v) return;
    gradeVocab(v.id, good);
    setFlipped(false);
    setIdx((i) => i + 1);
  };

  if (!ready) return <div style={{ height: 400 }} />;

  const card = queue[idx];

  return (
    <>
      <PageHeader title="คลังศัพท์ธุรกิจ" subtitle="ระบบทบทวนซ้ำ (spaced repetition) จำได้ยาวนาน" />

      <Link href="/vocab/quiz" className="card continue transition" style={{ marginTop: 4, textDecoration: "none", color: "#fff", background: "linear-gradient(135deg,var(--brand-deep),var(--brand))", border: "none" }}>
        <div className="ic" style={{ width: 52, height: 52, borderRadius: 14, display: "grid", placeItems: "center", fontSize: 26, flex: "none", background: "rgba(255,255,255,.16)" }}>🎮</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>เกมทายคำศัพท์</div>
          <div style={{ fontSize: 12.5, opacity: 0.9 }}>ตอบถูกสะสมคะแนน ตอบผิดจบเกม!</div>
        </div>
        <ChevronRight width={20} height={20} style={{ flex: "none", opacity: 0.9 }} />
      </Link>

      <div className="section-h" style={{ marginBottom: 6 }}><h2>ทบทวนด้วยแฟลชการ์ด</h2></div>
      <div className="seg">
        <button className={mode === "due" ? "on" : ""} onClick={() => { setMode("due"); setIdx(0); setFlipped(false); }}>
          ถึงรอบทบทวน
        </button>
        <button className={mode === "all" ? "on" : ""} onClick={() => { setMode("all"); setIdx(0); setFlipped(false); }}>
          ทั้งหมด
        </button>
      </div>

      {!card ? (
        <div className="empty">
          <div className="big">🎉</div>
          <div style={{ fontWeight: 700, fontSize: 16, color: "var(--ink)" }}>ทบทวนครบแล้ว!</div>
          <div style={{ marginTop: 6 }}>คุณจำศัพท์ที่ถึงรอบได้หมดแล้ว กลับมาใหม่พรุ่งนี้ หรือดู “ทั้งหมด”</div>
          <button className="cta" style={{ maxWidth: 220, margin: "18px auto 0" }} onClick={() => { setMode("all"); setIdx(0); }}>
            ดูศัพท์ทั้งหมด
          </button>
        </div>
      ) : (
        <>
          <div className="deck-meta">
            <span>คำที่ {idx + 1}/{queue.length}</span>
            <span>
              ระดับความจำ {"●".repeat(state.mastered[card.id] || 0)}
              {"○".repeat(Math.max(0, 3 - (state.mastered[card.id] || 0)))}
            </span>
          </div>
          <div className="deck">
            <div className={`flash${flipped ? " flip" : ""}`} onClick={() => setFlipped((f) => !f)}>
              <div className="face">
                <div className="word eng">{card.w}</div>
                <div className="pos">{card.pos}</div>
                <button
                  className="tts"
                  style={{ position: "absolute", top: 16, right: 16, fontSize: 16 }}
                  onClick={(e) => { e.stopPropagation(); speak(card.w); }}
                  aria-label="ฟังเสียง"
                >
                  🔊
                </button>
                <div className="tap">แตะเพื่อดูความหมาย</div>
              </div>
              <div className="face back-face">
                <div className="mean">{card.mean}</div>
                <div className="def">{card.def}</div>
                <div className="ex eng">
                  &ldquo;{card.ex}&rdquo;
                  <button className="tts" onClick={(e) => { e.stopPropagation(); speak(card.ex); }} aria-label="ฟังเสียง">🔊</button>
                </div>
                <div className="tap">แตะเพื่อพลิกกลับ</div>
              </div>
            </div>
          </div>
          <div className="grade">
            <button className="g-again" onClick={() => grade(false)}>ยังไม่แม่น 🔁</button>
            <button className="g-good" onClick={() => grade(true)}>จำได้ ✓</button>
          </div>
        </>
      )}
      <div style={{ height: 8 }} />
    </>
  );
}
