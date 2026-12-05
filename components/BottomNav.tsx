"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import { Icon } from "./icons";

const TABS = [
  { href: "/", label: "หน้าแรก", icon: "home" },
  { href: "/dictionary", label: "พจนานุกรม", icon: "book" },
  { href: "/games", label: "เกม", icon: "game" },
  { href: "/notebook", label: "สมุดคำ", icon: "bookmark" },
  { href: "/me", label: "ฉัน", icon: "user" },
];

export function BottomNav() {
  const path = usePathname();
  const { state } = useStore();
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur">
      <ul className="mx-auto flex max-w-lg">
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                className={cx("relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium", active ? "text-brand" : "text-ink-faint")}
              >
                <Icon name={t.icon} size={23} strokeWidth={active ? 2.3 : 1.8} />
                {t.label}
                {t.href === "/notebook" && state.notebook.length > 0 && (
                  <span className="absolute right-[calc(50%-20px)] top-1 rounded-full bg-brand px-1.5 text-[10px] leading-4 text-white">
                    {state.notebook.length}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
