"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { QUIZ_WORDS, QUIZ_CATS, QuizCat, QuizWord } from "@/lib/quizWords";
import { useStore } from "@/lib/store";
import { speak } from "@/lib/speech";
import { burst } from "@/components/confetti";
import PageHeader from "@/components/PageHeader";

type Phase = "start" | "play" | "over";
const BEST_KEY = "learnii_quiz_best";
const BOARD_KEY = "learnii_quiz_board";
const START_LIVES = 3;
const TIME_MS = 8000; // per question

interface BoardEntry {
  score: number;
  cat: string;
  date: string;
}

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

function catLabel(key: string) {
  return QUIZ_CATS.find((c) => c.key === key)?.label ?? key;
}

export default function QuizGame() {
  const { addXP } = useStore();
  const [phase, setPhase] = useState<Phase>("start");
  const [cat, setCat] = useState<QuizCat | "all">("all");
  const [queue, setQueue] = useState<QuizWord[]>([]);
  const [idx, setIdx] = useState(0);
  const [q, setQ] = useState<Question | null>(null);
  const [answered, setAnswered] = useState<{ choice: string | null; correct: boolean } | null>(null);

  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(START_LIVES);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIME_MS);

  const [best, setBest] = useState(0);
  const [board, setBoard] = useState<BoardEntry[]>([]);
  const [lastRank, setLastRank] = useState<number | null>(null);

  const timerRef = useRef<number | null>(null);
  const scoreRef = useRef(0);
  const livesRef = useRef(START_LIVES);
  const comboRef = useRef(0);
  const bestComboRef = useRef(0);
  const awarded = useRef(false);

  // load best + leaderboard
  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(BEST_KEY) || 0));
      setBoard(JSON.parse(localStorage.getItem(BOARD_KEY) || "[]"));
    } catch {
      /* ignore */
    }
    return () => stopTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const poolFor = useCallback(
    (c: QuizCat | "all") => (c === "all" ? QUIZ_WORDS : QUIZ_WORDS.filter((w) => w.cat === c)),
    []
  );

  const stopTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startTimer = useCallback(() => {
    stopTimer();
    const started = Date.now();
    setTimeLeft(TIME_MS);
    timerRef.current = window.setInterval(() => {
      const left = TIME_MS - (Date.now() - started);
      if (left <= 0) {
        stopTimer();
        setTimeLeft(0);
        handleTimeout();
      } else {
        setTimeLeft(left);
      }
    }, 100);
  }, []);

  const loadQuestion = useCallback(
    (nextIdx: number, qArr: QuizWord[], c: QuizCat | "all") => {
      setIdx(nextIdx);
      setAnswered(null);
      setQ(buildQuestion(qArr[nextIdx], poolFor(c)));
      startTimer();
    },
    [poolFor, startTimer]
  );

  const start = (c: QuizCat | "all") => {
    const shuffled = shuffle(poolFor(c));
    setCat(c);
    setQueue(shuffled);
    setScore(0);
    setLives(START_LIVES);
    setCombo(0);
    setBestCombo(0);
    scoreRef.current = 0;
    livesRef.current = START_LIVES;
    comboRef.current = 0;
    bestComboRef.current = 0;
    awarded.current = false;
    setLastRank(null);
    setPhase("play");
    loadQuestion(0, shuffled, c);
  };

  const endGame = () => {
    stopTimer();
    if (awarded.current) return;
    awarded.current = true;
    const finalScore = scoreRef.current;
    if (finalScore > 0) addXP(finalScore);
    try {
      if (finalScore > Number(localStorage.getItem(BEST_KEY) || 0)) {
        localStorage.setItem(BEST_KEY, String(finalScore));
        setBest(finalScore);
      }
      const entry: BoardEntry = {
        score: finalScore,
        cat,
        date: new Date().toLocaleDateString("th-TH", { day: "numeric", month: "short" }),
      };
      const prev: BoardEntry[] = JSON.parse(localStorage.getItem(BOARD_KEY) || "[]");
      const nextBoard = [...prev, entry].sort((a, b) => b.score - a.score).slice(0, 5);
      localStorage.setItem(BOARD_KEY, JSON.stringify(nextBoard));
      setBoard(nextBoard);
      const rank = nextBoard.findIndex((e) => e === entry);
      setLastRank(rank >= 0 ? rank + 1 : null);
    } catch {
      /* ignore */
    }
    setPhase("over");
    if (finalScore >= 10) setTimeout(burst, 150);
  };

  const advanceAfter = (delay: number) => {
    window.setTimeout(() => {
      const next = idx + 1;
      if (livesRef.current <= 0) {
        endGame();
        return;
      }
      if (next >= queue.length) {
        endGame(); // cleared the whole deck
        return;
      }
      loadQuestion(next, queue, cat);
    }, delay);
  };

  const handleTimeout = () => {
    setAnswered({ choice: null, correct: false });
    comboRef.current = 0;
    setCombo(0);
    livesRef.current -= 1;
    setLives(livesRef.current);
    advanceAfter(1200);
  };

  const answer = (opt: string) => {
    if (answered) return;
    stopTimer();
    const correct = opt === q!.word.th;
    setAnswered({ choice: opt, correct });
    if (correct) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      comboRef.current += 1;
      setCombo(comboRef.current);
      if (comboRef.current > bestComboRef.current) {
        bestComboRef.current = comboRef.current;
        setBestCombo(comboRef.current);
      }
      speak(q!.word.en);
      advanceAfter(650);
    } else {
      comboRef.current = 0;
      setCombo(0);
      livesRef.current -= 1;
      setLives(livesRef.current);
      advanceAfter(1200);
    }
  };

  // ---------- START ----------
  if (phase === "start") {
    return (
      <>
        <PageHeader title="เกมทายคำศัพท์" subtitle="ตอบให้ทันเวลา รักษาชีวิตให้ได้คะแนนสูงสุด" back backHref="/vocab" />
        <div className="card" style={{ padding: 18, background: "linear-gradient(135deg,var(--brand-deep),var(--brand))", color: "#fff", border: "none" }}>
          <div className="eyebrow" style={{ color: "rgba(255,255,255,.6)" }}>วิธีเล่น</div>
          <div style={{ fontSize: 14.5, fontWeight: 600, marginTop: 8, lineHeight: 1.6 }}>
            ⏱️ ตอบให้ทันเวลาแต่ละข้อ · ตอบถูก +1 คะแนน<br />
            ❤️ มี 3 ชีวิต — ตอบผิดหรือหมดเวลาเสีย 1 ชีวิต<br />
            🔥 ตอบถูกต่อเนื่องสะสมคอมโบ
          </div>
          <div className="streak-pill" style={{ marginTop: 12 }}>🏆 สถิติสูงสุด {best} คะแนน</div>
        </div>

        {board.length > 0 && (
          <>
            <div className="section-h"><h2>กระดานคะแนน</h2></div>
            <div className="card" style={{ padding: "6px 16px" }}>
              {board.map((e, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < board.length - 1 ? "1px solid var(--line)" : "none" }}>
                  <span className="num" style={{ width: 22, fontWeight: 800, color: i === 0 ? "var(--amber)" : "var(--ink-faint)" }}>{i + 1}</span>
                  <span style={{ fontSize: 20 }}>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "▫️"}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{e.score} คะแนน</div>
                    <div style={{ fontSize: 11.5, color: "var(--ink-faint)" }}>{catLabel(e.cat)} · {e.date}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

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

  // ---------- GAME OVER ----------
  if (phase === "over") {
    const cleared = idx + 1 >= queue.length && lives > 0;
    const isBest = score >= best && score > 0;
    return (
      <>
        <PageHeader title={cleared ? "เคลียร์ครบทุกคำ!" : "จบเกม"} back backHref="/vocab" />
        <div className="card" style={{ padding: 26, textAlign: "center", marginTop: 6 }}>
          <div style={{ fontSize: 46 }}>{cleared ? "🏆" : score >= 10 ? "🎉" : "💪"}</div>
          <div style={{ fontSize: 15, color: "var(--ink-faint)", marginTop: 6 }}>คะแนนของคุณ</div>
          <div className="score-big" style={{ color: "var(--brand)", fontSize: 56, marginTop: 4 }}>{score}</div>
          <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 12, fontSize: 13, color: "var(--ink-faint)" }}>
            <span>🔥 คอมโบสูงสุด {bestCombo}</span>
            <span>+{score} XP</span>
          </div>
          <div style={{ fontSize: 13.5, color: isBest ? "var(--brand)" : "var(--ink-faint)", marginTop: 12, fontWeight: isBest ? 700 : 400 }}>
            {isBest ? "🎊 ทำลายสถิติเดิม!" : `สถิติสูงสุด ${best} คะแนน`}
            {lastRank && ` · อันดับ ${lastRank} บนกระดาน`}
          </div>
          {!cleared && q && answered && !answered.correct && (
            <div style={{ marginTop: 16, padding: 14, borderRadius: 14, background: "var(--coral-tint)", textAlign: "left" }}>
              <div style={{ fontSize: 12, color: "var(--ink-faint)" }}>คำสุดท้าย</div>
              <div className="eng" style={{ fontWeight: 700, fontSize: 17, marginTop: 2 }}>
                {q.word.en}{" "}
                <button className="tts" onClick={() => speak(q.word.en)} aria-label="ฟังเสียง">🔊</button>
              </div>
              <div style={{ fontSize: 14, marginTop: 2 }}>= {q.word.th}</div>
            </div>
          )}
        </div>
        <button className="cta" onClick={() => start(cat)}>เล่นอีกครั้ง</button>
        <button className="cta ghost" onClick={() => setPhase("start")}>เปลี่ยนสายงาน / ดูกระดาน</button>
        <div style={{ height: 8 }} />
      </>
    );
  }

  // ---------- PLAY ----------
  const total = queue.length;
  const timePct = Math.max(0, (timeLeft / TIME_MS) * 100);
  const urgent = timeLeft <= 3000;
  return (
    <>
      <div className="phead">
        <button className="back" aria-label="ออกจากเกม" onClick={() => { stopTimer(); setPhase("start"); }}>✕</button>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 16, letterSpacing: 2 }} aria-label={`เหลือ ${lives} ชีวิต`}>
              {"❤️".repeat(lives)}{"🤍".repeat(Math.max(0, START_LIVES - lives))}
            </span>
            <span className="num" style={{ fontSize: 20, fontWeight: 800, color: "var(--brand)" }}>{score}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 4, fontSize: 11.5, color: "var(--ink-faint)" }}>
            <span>ข้อ {idx + 1}/{total}</span>
            {combo >= 2 && <span style={{ color: "var(--amber)", fontWeight: 700 }}>🔥 คอมโบ {combo}</span>}
          </div>
        </div>
      </div>

      {/* timer bar */}
      <div className="bar" style={{ height: 8, margin: "2px 0 4px" }}>
        <i style={{ width: `${timePct}%`, background: urgent ? "var(--coral)" : "var(--brand)", transition: "width .1s linear" }} />
      </div>

      {q && (
        <>
          <div className="card" style={{ padding: "32px 20px", textAlign: "center", marginTop: 8 }}>
            <div className="eyebrow" style={{ marginBottom: 14 }}>คำนี้แปลว่าอะไร</div>
            <div className="eng" style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-.01em" }}>{q.word.en}</div>
            <button className="listen-btn ghost" style={{ marginTop: 16 }} onClick={() => speak(q.word.en)}>🔊 ฟังเสียง</button>
          </div>

          <div className="choices" style={{ marginTop: 16 }}>
            {q.options.map((opt) => {
              let style: React.CSSProperties = { fontSize: 15 };
              if (answered) {
                if (opt === q.word.th) {
                  style = { ...style, borderColor: "var(--success)", background: "var(--brand-tint)", color: "var(--brand-deep)", fontWeight: 700 };
                } else if (opt === answered.choice) {
                  style = { ...style, borderColor: "var(--coral)", background: "var(--coral-tint)", color: "#b53a2a", fontWeight: 700 };
                } else {
                  style = { ...style, opacity: 0.5 };
                }
              }
              return (
                <button key={opt} className="choice" style={style} disabled={!!answered} onClick={() => answer(opt)}>
                  {opt}
                  {answered && opt === q.word.th && " ✓"}
                  {answered && opt === answered.choice && opt !== q.word.th && " ✗"}
                </button>
              );
            })}
          </div>
          {answered && answered.choice === null && (
            <div className="coach" style={{ marginTop: 12, background: "var(--coral-tint)", color: "#b53a2a", textAlign: "center" }}>
              ⏱️ หมดเวลา! เสีย 1 ชีวิต
            </div>
          )}
        </>
      )}
      <div style={{ height: 8 }} />
    </>
  );
}
