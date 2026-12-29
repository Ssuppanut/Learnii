import Link from "next/link";
import { SKY, Stars } from "./Scene";

/** Night-scene entry to ฝนอักษร on the home and games pages. */
export function StormBanner({ best }: { best?: number }) {
  return (
    <Link href="/games/storm" className="relative flex items-end gap-4 overflow-hidden rounded-2xl p-4 pb-7 text-[#f4ead2] active:scale-[.99]" style={{ background: SKY }}>
      <Stars count={18} />
      <span className="storm-float relative flex flex-col items-center" aria-hidden>
        <span className="h-2.5 w-px bg-[#e3ae4c]/70" />
        <span className="rounded-lg border-2 border-[#c8372d] bg-[#f7ecd6] px-2 font-hanserif text-4xl font-bold leading-snug text-[#1b1410]" lang="zh-CN">
          雨
        </span>
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-xl font-bold leading-tight">ฝนอักษร</span>
        <span className="mt-1 block text-sm text-white/80">เขียนตัวอักษรที่ตกลงมาให้ทันก่อนถึงกำแพง มีด่านตัวง่ายสำหรับมือใหม่{best ? ` · สถิติ ${best}` : ""}</span>
      </span>
      <span className="absolute inset-x-0 bottom-0 h-3 bg-[#5a2a24]" />
    </Link>
  );
}
