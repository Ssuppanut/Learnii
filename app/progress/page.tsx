"use client";

import Link from "next/link";
import { useStore, levelInfo, masteredCount } from "@/lib/store";
import { CONVOS, VOCAB } from "@/lib/content";
import PageHeader from "@/components/PageHeader";

const DAYS = ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"];

export default function ProgressPage() {
  const { state, ready, reset, toast } = useStore();
  if (!ready) return <div style={{ height: 400 }} />;

  const li = levelInfo(state.xp);
  const mastered = masteredCount(state.mastered);
  const today = (new Date().getDay() + 6) % 7;

  const doReset = () => {
    if (confirm("รีเซ็ตความคืบหน้าทั้งหมด?")) {
      reset();
      toast("รีเซ็ตแล้ว");
    }
  };

  return (
    <>
      <PageHeader title="ความก้าวหน้า" subtitle="ความสม่ำเสมอคือกุญแจสำคัญที่สุด" />

      <div className="card level-row">
        <div className="level-badge">{li.lvl}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>เลเวล {li.lvl} · นักสื่อสารมือโปร</div>
          <div style={{ fontSize: 12.5, color: "var(--ink-faint)", marginTop: 2 }}>
            อีก {li.need - li.into} XP ไปเลเวล {li.lvl + 1}
          </div>
          <div className="bar" style={{ marginTop: 8 }}>
            <i style={{ width: `${li.pct}%` }} />
          </div>
        </div>
      </div>

      <div className="stat-grid" style={{ marginTop: 14 }}>
        <div className="card stat"><div className="k">🔥 สตรีค</div><div className="v num">{state.streak}<small> วัน</small></div></div>
        <div className="card stat"><div className="k">⭐ คะแนนรวม</div><div className="v num">{state.xp}<small> XP</small></div></div>
        <div className="card stat"><div className="k">💬 บทสนทนาจบ</div><div className="v num">{state.convoDone.length}<small>/{CONVOS.length}</small></div></div>
        <div className="card stat"><div className="k">🗂️ ศัพท์แม่นแล้ว</div><div className="v num">{mastered}<small>/{VOCAB.length}</small></div></div>
      </div>

      <div className="section-h"><h2>กิจกรรม 7 วันล่าสุด</h2></div>
      <div className="card" style={{ padding: "16px 14px" }}>
        <div className="week">
          {state.week.map((v, i) => (
            <div key={i} className={`day${i === today ? " today" : ""}`}>
              <div className={`col${v ? "" : " empty"}`} style={{ height: v ? `${30 + v * 70}%` : "8%" }} />
              <div className="lbl">{DAYS[i]}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="section-h"><h2>ความจำศัพท์</h2></div>
      <div className="card" style={{ padding: 16 }}>
        {VOCAB.slice(0, 6).map((v) => {
          const b = state.mastered[v.id] || 0;
          return (
            <div key={v.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0" }}>
              <div className="eng" style={{ fontWeight: 600, fontSize: 14, flex: 1 }}>{v.w}</div>
              <div className="bar" style={{ width: 120, margin: 0 }}>
                <i style={{ width: `${(b / 5) * 100}%`, background: b >= 3 ? "var(--success)" : "var(--amber)" }} />
              </div>
            </div>
          );
        })}
        <div style={{ textAlign: "center", marginTop: 10 }}>
          <Link href="/vocab" className="link" style={{ color: "var(--brand)", fontWeight: 600, fontSize: 13 }}>
            ทบทวนศัพท์ทั้งหมด →
          </Link>
        </div>
      </div>

      <button className="cta ghost" onClick={doReset}>รีเซ็ตความคืบหน้า (สำหรับเดโม)</button>
      <div style={{ height: 8 }} />
    </>
  );
}
