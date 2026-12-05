"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BottomNav } from "./BottomNav";

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const playing = /^\/games\/[^/]+/.test(path);
  return (
    <>
      <main className={playing ? "mx-auto min-h-dvh max-w-lg" : "mx-auto min-h-dvh max-w-lg pb-24"}>{children}</main>
      {!playing && <BottomNav />}
    </>
  );
}
