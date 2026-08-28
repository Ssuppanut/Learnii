"use client";

import { ReactNode, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import BottomNav from "./BottomNav";

export default function AppShell({ children }: { children: ReactNode }) {
  const { toastMsg } = useStore();
  const pathname = usePathname();
  const scrollRef = useRef<HTMLDivElement>(null);

  // reset scroll position on route change
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [pathname]);

  return (
    <div id="app">
      <div className="scroll" ref={scrollRef}>
        <div className="rise" key={pathname}>
          {children}
        </div>
      </div>
      <BottomNav />
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </div>
  );
}
