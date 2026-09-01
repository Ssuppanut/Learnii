"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { QUIZ_WORDS, QUIZ_CATS, QuizCat, QuizWord } from "@/lib/quizWords";
import { useStore } from "@/lib/store";
import { speak } from "@/lib/speech";
import { burst } from "@/components/confetti";
import PageHeader from "@/components/PageHeader";

type Phase = "start" | "play" | "over" | "win";
const BEST_KEY = "learnii_quiz_best";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Question {
  word: QuizWord;
  options: string[];
}

function buildQuestion(word: QuizWord, pool: QuizWord[]): Question {
  const sameCat = pool.filter((w) => w.cat === word.cat && w.th !== word.th);
  const others = pool.filter((w) => w.cat !== word.cat && w.th !== word.th);
  const distractors: string[] = [];
  const seen = new Set([word.th]);
  for (const w of [...shuffle(sameCat), ...shuffle(others)]) {
    if (distractors.length >= 3) break;
    if (!seen.has(w.th)) {
      seen.add(w.th);
      distractors.push(w.th);
    }
  }
  return { word, options: shuffle([word.th, ...distractors]) };
}

export default function QuizGame() {
  const { addXP, toast } = useStore();
  const [phase, setPhase] = useState<Phase>("start");
  const [cat, setCat] = useState<QuizCat | "all">("all");
  const [queue, setQueue] = useState<QuizWord[]>([]);
  const [idx, setIdx] = useState(0);
  const [q, setQ] = useState<Question | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const awarded = useRef(false);

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(BEST_KEY) || 0));
    } catch {
      /* ignore */
    }
  }, []);

  const poolFor = useCallback(
    (c: QuizCat | "all") => (c === "all" ? QUIZ_WORDS : QUIZ_WORDS.filter((w) => w.cat === c)),
    []
  );

  const start = (c: QuizCat | "all") => {
    const pool = poolFor(c);
    const shuffled = shuffle(pool);
    setCat(c);
    setQueue(shuffled);
    setIdx(0);
    setScore(0);
    setPicked(null);
    awarded.current = false;
    setQ(buildQuestion(shuffled[0], pool));
    setPhase("play");
  };

  const endGame = (finalScore: number, won: boolean) => {
    if (!awarded.current) {
      awarded.current = true;
      if (finalScore > 0) addXP(finalScore);
      try {
        if (finalScore > best) {
          localStorage.setItem(BEST_KEY, String(finalScore));
          setBest(finalScore);
        }
      } catch {
        /* ignore */
      }
    }
    setPhase(won ? "win" : "over");
    if (won || finalScore >= 10) setTimeout(burst, 150);
  };

  const answer = (opt: string) => {
    if (picked) return;
    setPicked(opt);
    const correct = opt === q!.word.th;
    if (!correct) {
      setTimeout(() => endGame(score, false), 1100);
      return;
    }
    const newScore = score + 1;
    setScore(newScore);
    speak(q!.word.en);
    setTimeout(() => {
      const next = idx + 1;
      if (next >= queue.length) {
        endGame(newScore, true);
        return;
      }
      setIdx(next);
      setPicked(null);
      setQ(buildQuestion(queue[next], poolFor(cat)));
    }, 650);
  };

  // ---------- START ----------
  if (phase === "start") {
    return (
      <>
        <PageHeader title="เกมทายคำศัพท์" subtitle="ดูคำอังกฤษ แล้วเลือกความหมายไทยให้ถูก" back backHref="/vocab" />
        <div className="card" style={{ padding: 18, background: "linear-gradient(135deg,var(--brand-deep),var(--brand))", color: "#fff", border: "none" }}>
          <div className="eyebrow" style={{ color: "rgba(255,255,255,.6)" }}>วิธีเล่น</div>
          <div style={{ fontSize: 15, fontWeight: 700, marginTop: 8, lineHeight: 1.5 }}>
            ตอบถูกได้ 1 คะแนน แล้วไปข้อต่อไปเรื่อย ๆ<br />ตอบผิดแม้แต่ข้อเดียว = จบเกมทันที ⚡
          </div>
          <div className="streak-pill" style={{ marginTop: 12 }}>🏆 สถิติสูงสุด {best} คะแนน</div>
        </div>

        <div className="section-h"><h2>เลือกสายงาน</h2></div>
        {QUIZ_CATS.map((c) => {
          const count = c.key === "all" ? QUIZ_WORDS.length : QUIZ_WORDS.filter((w) => w.cat === c.key).length;
          return (
            <button key={c.key} className="card rowcard transition" style={{ width: "100%", textAlign: "left", cursor: "pointer", background: "var(--surface)" }} onClick={() => start(c.key)}>
              <div className="ic" style={{ background: "var(--brand-tint)" }}>{c.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="t">{c.label}</div>
                <div className="s">{count} คำ</div>
              </div>
              <span className="tag beg">เริ่มเล่น →</span>
            </button>
          );
        })}
        <div style={{ height: 8 }} />
      </>
    );
  }

  // ---------- GAME OVER / WIN ----------
  if (phase === "over" || phase === "win") {
    const won = phase === "win";
    return (
      <>
        <PageHeader title={won ? "จบทุกคำแล้ว!" : "จบเกม"} back backHref="/vocab" />
        <div className="card" style={{ padding: 26, textAlign: "center", marginTop: 6 }}>
          <div style={{ fontSize: 46 }}>{won ? "🏆" : score >= 10 ? "🎉" : "💪"}</div>
          <div style={{ fontSize: 15, color: "var(--ink-faint)", marginTop: 6 }}>คะแนนของคุณ</div>
          <div className="score-big" style={{ color: "var(--brand)", fontSize: 56, marginTop: 4 }}>{score}</div>
          <div style={{ fontSize: 13.5, color: "var(--ink-faint)", marginTop: 8 }}>
            {won ? "ตอบถูกครบทุกคำในสายนี้ สุดยอด!" : score >= best && score > 0 ? "🎊 ทำลายสถิติเดิม!" : `สถิติสูงสุด ${best} คะแนน`}
          </div>
          {!won && q && (
            <div style={{ marginTop: 16, padding: 14, borderRadius: 14, background: "var(--coral-tint)", textAlign: "left" }}>
              <div style={{ fontSize: 12, color: "var(--ink-faint)" }}>คำที่พลาด</div>
              <div className="eng" style={{ fontWeight: 700, fontSize: 17, marginTop: 2 }}>
                {q.word.en} <button className="tts" onClick={() => speak(q.word.en)} aria-label="ฟังเสียง">🔊</button>
              </div>
              <div style={{ fontSize: 14, marginTop: 2 }}>= {q.word.th}</div>
            </div>
          )}
          <div style={{ fontSize: 13, color: "var(--ink-faint)", marginTop: 14 }}>+{score} XP</div>
        </div>
        <button className="cta" onClick={() => start(cat)}>เล่นอีกครั้ง</button>
        <button className="cta ghost" onClick={() => setPhase("start")}>เปลี่ยนสายงาน</button>
        <div style={{ height: 8 }} />
      </>
    );
  }

  // ---------- PLAY ----------
  const total = queue.length;
  return (
    <>
      <div className="phead">
        <button className="back" aria-label="ออกจากเกม" onClick={() => setPhase("start")}>✕</button>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span className="eyebrow">คะแนน</span>
            <span className="num" style={{ fontSize: 20, fontWeight: 800, color: "var(--brand)" }}>{score}</span>
          </div>
          <div className="bar" style={{ marginTop: 6 }}>
            <i style={{ width: `${(idx / total) * 100}%` }} />
          </div>
        </div>
      </div>

      {q && (
        <>
          <div className="card" style={{ padding: "34px 20px", textAlign: "center", marginTop: 8 }}>
            <div className="eyebrow" style={{ marginBottom: 14 }}>คำนี้แปลว่าอะไร</div>
            <div className="eng" style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-.01em" }}>{q.word.en}</div>
            <button className="listen-btn ghost" style={{ marginTop: 16 }} onClick={() => speak(q.word.en)}>🔊 ฟังเสียง</button>
          </div>

          <div className="choices" style={{ marginTop: 16 }}>
            {q.options.map((opt) => {
              let cls = "choice";
              let style: React.CSSProperties = { fontSize: 15 };
              if (picked) {
                if (opt === q.word.th) {
                  style = { ...style, borderColor: "var(--success)", background: "var(--brand-tint)", color: "var(--brand-deep)", fontWeight: 700 };
                } else if (opt === picked) {
                  style = { ...style, borderColor: "var(--coral)", background: "var(--coral-tint)", color: "#b53a2a", fontWeight: 700 };
                } else {
                  style = { ...style, opacity: 0.55 };
                }
              }
              return (
                <button key={opt} className={cls} style={style} disabled={!!picked} onClick={() => answer(opt)}>
                  {opt}
                  {picked && opt === q.word.th && " ✓"}
                  {picked && opt === picked && opt !== q.word.th && " ✗"}
                </button>
              );
            })}
          </div>
        </>
      )}
      <div style={{ height: 8 }} />
    </>
  );
}
