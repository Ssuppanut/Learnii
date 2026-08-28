"use client";

import Link from "next/link";
import { CONVOS } from "@/lib/content";
import { useStore } from "@/lib/store";
import PageHeader from "@/components/PageHeader";
import { ChevronRight } from "@/components/icons";

const LEVEL: Record<string, [string, string]> = {
  beg: ["beg", "เริ่มต้น"],
  int: ["int", "กลาง"],
  adv: ["adv", "สูง"],
};

export default function ConversationsPage() {
  const { state, ready } = useStore();
  return (
    <>
      <PageHeader title="บทสนทนาในที่ทำงาน" subtitle="ฝึกโต้ตอบสถานการณ์จริง เลือกคำตอบที่โปรที่สุด" />
      {CONVOS.map((c) => {
        const done = ready && state.convoDone.includes(c.id);
        const lv = LEVEL[c.level];
        return (
          <Link key={c.id} href={`/conversations/${c.id}`} className="card rowcard transition" style={{ textDecoration: "none", color: "inherit" }}>
            <div className="ic" style={{ background: c.bg }}>{c.icon}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="t">
                {c.title} {done && <span style={{ color: "var(--success)" }}>✓</span>}
              </div>
              <div className="s">{c.th}</div>
            </div>
            <span className={`tag ${lv[0]}`}>{lv[1]}</span>
            <ChevronRight className="chev" width={20} height={20} style={{ marginLeft: 8 }} />
          </Link>
        );
      })}
      <div style={{ height: 8 }} />
    </>
  );
}
