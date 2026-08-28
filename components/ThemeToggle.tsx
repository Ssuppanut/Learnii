"use client";

import { useStore } from "@/lib/store";
import { SunIcon } from "./icons";

export default function ThemeToggle() {
  const { toast } = useStore();
  const toggle = () => {
    const root = document.documentElement;
    const cur = root.getAttribute("data-theme");
    const dark = cur ? cur === "dark" : window.matchMedia("(prefers-color-scheme:dark)").matches;
    root.setAttribute("data-theme", dark ? "light" : "dark");
    toast(dark ? "โหมดสว่าง ☀️" : "โหมดมืด 🌙");
  };
  return (
    <button className="icon-btn" onClick={toggle} aria-label="สลับธีมสว่าง/มืด">
      <SunIcon width={20} height={20} />
    </button>
  );
}
