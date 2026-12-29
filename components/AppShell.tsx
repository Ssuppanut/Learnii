"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { forgetBeforeRestore } from "@/lib/backup";
import { BottomNav } from "./BottomNav";
import { SaveNotice } from "./SaveNotice";
import { VoiceNotice } from "./VoiceNotice";

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const fullScreen = /^\/games\/[^/]+/.test(path) || ["/start", "/lesson", "/sounds"].includes(path);

  // Undoing a restore is only offered until the learner leaves the page, however they leave it.
  useEffect(() => {
    if (path !== "/me") forgetBeforeRestore();
  }, [path]);

  return (
    <>
      <SaveNotice compact={fullScreen} />
      <main className={fullScreen ? "mx-auto min-h-dvh max-w-lg" : "mx-auto min-h-dvh max-w-lg pb-24"}>{children}</main>
      {!fullScreen && <BottomNav />}
      <VoiceNotice />
    </>
  );
}
