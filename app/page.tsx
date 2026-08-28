"use client";

import Link from "next/link";
import { useStore, levelInfo, dueCount, nextConvo } from "@/lib/store";
import { VOCAB } from "@/lib/content";
import ThemeToggle from "@/components/ThemeToggle";
import TtsButton from "@/components/TtsButton";
import { ChevronRight } from "@/components/icons";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "สวัสดีตอนเช้า";
  if (h < 17) return "สวัสดีตอนบ่าย";
  return "สวัสดีตอนเย็น";
}

export default function HomePage() {
  const { state, ready } = useStore();

  if (!ready) return <div style={{ height: 400 }} />;

  const { goalDone: g, goalTarget: gt } = state;
  const pct = Math.min(100, Math.round((g / gt) * 100));
  const li = levelInfo(state.xp);
  const next = nextConvo(state.convoDone);
  const potd = VOCAB[new Date().getDate() % VOCAB.length];

  return (
    <>
      <div className="topbar">
        <div>
          <div className="hello-k">{greeting()} 👋</div>
          <div className="hello-n">{state.name}</div>
        </div>
        <ThemeToggle />
      </div>

      <div className="hero card">
        <div className="ring" style={{ ["--p" as any]: pct }}>
          <span>
            <b>
              {g}/{gt}
            </b>
            <small>บทเรียน</small>
          </span>
        </div>
        <div className="hero-txt">
          <div className="t">เป้าหมายวันนี้</div>
          <div className="s">
            {g >= gt ? "เยี่ยมมาก! ทำครบเป้าแล้ว 🎉" : `อีก ${gt - g} บทเรียนก็ครบเป้าวันนี้แล้ว`}
          </div>
          <span className="streak-pill">🔥 สตรีค {state.streak} วัน</span>
        </div>
      </div>

      <div className="section-h">
        <h2>เรียนต่อจากเดิม</h2>
      </div>
      <Link href={`/conversations/${next.id}`} className="card continue transition" style={{ textDecoration: "none", color: "inherit" }}>
        <div className="ic" style={{ background: next.bg, width: 52, height: 52, borderRadius: 14, display: "grid", placeItems: "center", fontSize: 24, flex: "none" }}>
          {next.icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{next.title}</div>
          <div style={{ fontSize: 12.5, color: "var(--ink-faint)" }}>{next.th}</div>
          <div className="bar">
            <i style={{ width: state.convoDone.includes(next.id) ? "100%" : "15%" }} />
          </div>
        </div>
        <ChevronRight className="chev" width={20} height={20} />
      </Link>

      <div className="section-h">
        <h2>ฝึกด่วน</h2>
      </div>
      <div className="quick">
        <Link href="/speaking" className="card q transition" style={{ textDecoration: "none", color: "inherit" }}>
          <div className="ic" style={{ background: "var(--coral-tint)" }}>🎙️</div>
          <div>
            <div className="qt">ฝึกออกเสียง</div>
            <div className="qs">อัดเสียง แล้ว AI ให้คะแนน</div>
          </div>
        </Link>
        <Link href="/vocab" className="card q transition" style={{ textDecoration: "none", color: "inherit" }}>
          <div className="ic" style={{ background: "var(--brand-tint)" }}>🗂️</div>
          <div>
            <div className="qt">ทบทวนศัพท์</div>
            <div className="qs">{dueCount(state.mastered)} คำถึงรอบทบทวน</div>
          </div>
        </Link>
        <Link href="/conversations" className="card q transition" style={{ textDecoration: "none", color: "inherit" }}>
          <div className="ic" style={{ background: "var(--amber-tint)" }}>💬</div>
          <div>
            <div className="qt">บทสนทนา</div>
            <div className="qs">สถานการณ์งานจริง</div>
          </div>
        </Link>
        <Link href="/progress" className="card q transition" style={{ textDecoration: "none", color: "inherit" }}>
          <div className="ic" style={{ background: "var(--surface-2)" }}>📈</div>
          <div>
            <div className="qt">ความก้าวหน้า</div>
            <div className="qs">เลเวล {li.lvl} · {state.xp} XP</div>
          </div>
        </Link>
      </div>

      <div className="section-h">
        <h2>สำนวนประจำวัน</h2>
      </div>
      <div className="card potd">
        <div className="eyebrow" style={{ color: "rgba(255,255,255,.6)" }}>Phrase of the day</div>
        <div className="big eng" style={{ marginTop: 8 }}>&ldquo;{potd.ex}&rdquo;</div>
        <div className="th">
          <b>{potd.w}</b> — {potd.mean}
        </div>
        <div className="row">
          <TtsButton text={potd.ex} className="mini" label="🔊 ฟังเสียง" />
          <Link href="/vocab" className="mini" style={{ textDecoration: "none" }}>
            เพิ่มในคลัง →
          </Link>
        </div>
      </div>
      <div style={{ height: 8 }} />
    </>
  );
}
