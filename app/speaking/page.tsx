"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SPEAK } from "@/lib/content";
import { speechSupported } from "@/lib/speech";
import PageHeader from "@/components/PageHeader";
import { ChevronRight } from "@/components/icons";

export default function SpeakingPage() {
  const [supported, setSupported] = useState(true);
  useEffect(() => setSupported(speechSupported()), []);

  return (
    <>
      <PageHeader
        title="ฝึกพูด & ออกเสียง"
        subtitle={supported ? "กดไมค์ อ่านออกเสียง แล้วรับคะแนนทันที" : "ฟังเสียงต้นแบบและฝึกพูดตามได้"}
      />
      {SPEAK.map((g) => (
        <div key={g.cat}>
          <div className="section-h" style={{ marginTop: 20 }}>
            <h2>{g.cat}</h2>
          </div>
          {g.items.map((it) => (
            <Link key={it.id} href={`/speaking/${it.id}`} className="card rowcard transition" style={{ textDecoration: "none", color: "inherit" }}>
              <div className="ic" style={{ background: "var(--coral-tint)" }}>🎙️</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="t eng" style={{ fontSize: 14.5 }}>{it.en}</div>
                <div className="s">{it.th}</div>
              </div>
              <ChevronRight className="chev" width={20} height={20} />
            </Link>
          ))}
        </div>
      ))}
      <div style={{ height: 8 }} />
    </>
  );
}
