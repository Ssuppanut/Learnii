"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BottomNav } from "./BottomNav";
import { SaveNotice } from "./SaveNotice";
import { VoiceNotice } from "./VoiceNotice";

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const fullScreen = /^\/games\/[^/]+/.test(path) || ["/start", "/lesson", "/sounds"].includes(path);
  return (
    <>
      <SaveNotice />
      <main className={fullScreen ? "mx-auto min-h-dvh max-w-lg" : "mx-auto min-h-dvh max-w-lg pb-24"}>{children}</main>
      {!fullScreen && <BottomNav />}
      <VoiceNotice />
    </>
  );
}
