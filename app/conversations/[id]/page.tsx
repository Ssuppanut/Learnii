"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { CONVOS } from "@/lib/content";
import { isChoice, ChoiceOption, ChoiceTurn, Conversation } from "@/lib/types";
import { useStore } from "@/lib/store";
import { speak } from "@/lib/speech";
import { burst } from "@/components/confetti";
import PageHeader from "@/components/PageHeader";
import TtsButton from "@/components/TtsButton";

type Entry =
  | { kind: "npc"; who: string; en: string; th: string }
  | { kind: "you"; en: string }
  | { kind: "coach"; ok: boolean; html: string; en?: string }
  | { kind: "choices"; turn: ChoiceTurn }
  | { kind: "done" };

function scrollDown() {
  const el = document.querySelector(".scroll");
  if (el) el.scrollTop = el.scrollHeight;
}

export default function ConversationRunner() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const convo = CONVOS.find((c) => c.id === id) as Conversation | undefined;
  const { addXP, completeConvo } = useStore();

  const [feed, setFeed] = useState<Entry[]>([]);
  const stepRef = useRef(0);
  const doneRef = useRef(false);

  const advance = useCallback(() => {
    if (!convo) return;
    const turns = convo.turns;
    const additions: Entry[] = [];
    while (stepRef.current < turns.length) {
      const t = turns[stepRef.current];
      if (isChoice(t)) {
        additions.push({ kind: "choices", turn: t });
        setFeed((f) => [...f, ...additions]);
        setTimeout(scrollDown, 30);
        return;
      }
      additions.push({ kind: "npc", who: t.who, en: t.en, th: t.th });
      stepRef.current++;
    }
    // finished
    additions.push({ kind: "done" });
    setFeed((f) => [...f, ...additions]);
    if (!doneRef.current) {
      doneRef.current = true;
      completeConvo(convo.id);
      setTimeout(burst, 150);
    }
    setTimeout(scrollDown, 30);
  }, [convo, completeConvo]);

  // start
  useEffect(() => {
    stepRef.current = 0;
    doneRef.current = false;
    setFeed([]);
    const t = setTimeout(advance, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const restart = useCallback(() => {
    stepRef.current = 0;
    doneRef.current = true; // already counted; don't re-award on replay
    setFeed([]);
    setTimeout(advance, 0);
  }, [advance]);

  const pick = (turn: ChoiceTurn, opt: ChoiceOption) => {
    const best = turn.options.find((o) => o.best)!;
    setFeed((f) => {
      const withoutChoices = f.filter((e) => e.kind !== "choices");
      const you: Entry = { kind: "you", en: opt.en };
      const coach: Entry = opt.best
        ? { kind: "coach", ok: true, html: `✅ <b>เยี่ยม!</b> ${turn.coach}`, en: opt.en }
        : { kind: "coach", ok: false, html: `💡 ลองแบบนี้ดู: <b>&ldquo;${best.en}&rdquo;</b><br>${turn.coach}` };
      return [...withoutChoices, you, coach];
    });
    if (opt.best) addXP(10);
    stepRef.current++;
    setTimeout(scrollDown, 30);
    setTimeout(advance, 480);
  };

  if (!convo) {
    return (
      <>
        <PageHeader title="ไม่พบบทสนทนา" back backHref="/conversations" />
        <div className="empty">
          <div className="big">🤔</div>
          ไม่พบบทสนทนานี้
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title={convo.title} subtitle={convo.th} back backHref="/conversations" />
      <div className="chat">
        {feed.map((e, i) => {
          if (e.kind === "npc")
            return (
              <div className="bubble them" key={i}>
                <div className="who">{e.who}</div>
                {e.en}
                <TtsButton text={e.en} />
                <div className="th">{e.th}</div>
              </div>
            );
          if (e.kind === "you")
            return (
              <div className="bubble you" key={i}>
                {e.en}
              </div>
            );
          if (e.kind === "coach")
            return (
              <div
                className="coach"
                key={i}
                style={e.ok ? undefined : { background: "var(--coral-tint)", color: "#b53a2a" }}
              >
                <span dangerouslySetInnerHTML={{ __html: e.html }} />
                {e.en && <TtsButton text={e.en} />}
              </div>
            );
          if (e.kind === "choices")
            return (
              <div className="choices" key={i}>
                <div className="eyebrow" style={{ margin: "2px 2px" }}>
                  {e.turn.q}
                </div>
                {e.turn.options.map((o, j) => (
                  <button className="choice" key={j} onClick={() => pick(e.turn, o)}>
                    {o.en}
                    <span className="th">{o.th}</span>
                  </button>
                ))}
              </div>
            );
          // done
          return (
            <div key={i}>
              <div className="coach" style={{ textAlign: "center", background: "var(--brand)", color: "#fff" }}>
                🎉 จบบทสนทนา! +30 XP
                <br />
                <b>เก่งมาก</b> ลองอ่านออกเสียงบทนี้ซ้ำเพื่อจำได้ขึ้นใจ
              </div>
              <button className="cta ghost" onClick={restart}>
                เล่นอีกครั้ง
              </button>
              <button className="cta" onClick={() => router.push("/conversations")}>
                เลือกบทอื่น
              </button>
            </div>
          );
        })}
      </div>
      <div style={{ height: 8 }} />
    </>
  );
}
