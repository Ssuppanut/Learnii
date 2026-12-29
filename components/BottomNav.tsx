"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  return (
    <nav aria-label="เมนูหลัก" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface">
      <ul className="mx-auto flex max-w-lg">
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" || path === "/lessons" : path.startsWith(t.href);
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cx("flex min-h-[52px] flex-col items-center gap-0.5 py-2 text-[11px] font-medium", active ? "text-brand" : "text-ink-soft")}
              >
                <Icon name={t.icon} size={23} strokeWidth={active ? 2.3 : 1.8} />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
