"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, ChatIcon, MicIcon, CardsIcon, ChartIcon } from "./icons";

const TABS = [
  { href: "/", label: "หน้าหลัก", Icon: HomeIcon },
  { href: "/conversations", label: "บทสนทนา", Icon: ChatIcon },
  { href: "/speaking", label: "ฝึกพูด", Icon: MicIcon },
  { href: "/vocab", label: "คลังศัพท์", Icon: CardsIcon },
  { href: "/progress", label: "ความก้าวหน้า", Icon: ChartIcon },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="nav">
      {TABS.map(({ href, label, Icon }) => (
        <Link key={href} href={href} className={isActive(pathname, href) ? "on" : ""}>
          <Icon />
          {label}
          <span className="dot" />
        </Link>
      ))}
    </nav>
  );
}
