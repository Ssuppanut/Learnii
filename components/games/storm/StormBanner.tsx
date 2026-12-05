import Link from "next/link";
import { Icon } from "../../icons";
import { SKY, Stars } from "./Scene";

/** Featured card for 字雨 on the home and games pages. */
export function StormBanner({ best }: { best?: number }) {
  return (
    <Link href="/games/storm" className="relative block overflow-hidden rounded-2xl text-[#f4ead2] shadow-sm active:scale-[.99]" style={{ background: SKY }}>
      <Stars count={18} />
      <div className="absolute right-4 top-3 rounded-full border border-[#ff6b5e]/70 bg-black/30 px-2.5 py-0.5 text-xs font-semibold text-[#ff8a80]">ใหม่</div>
      <div className="relative flex items-end gap-3 p-4 pt-5">
        <div className="storm-float flex flex-col items-center">
          <span className="h-2.5 w-px bg-[#e3ae4c]/70" />
          <span className="rounded-lg border-2 border-[#c8372d] bg-[#f7ecd6] px-2 font-hanserif text-3xl font-bold leading-snug text-[#1b1410] shadow-[0_0_18px_rgba(255,190,120,.35)]">雨</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-han text-xs text-[#ff8a80]">字雨 · เกมฝึกเขียน</p>
          <p className="text-lg font-bold leading-tight">ฝนอักษร</p>
          <p className="text-xs text-white/70">เขียนตัวอักษรที่ตกลงมาให้ทันก่อนถึงกำแพง{best ? ` · สถิติ ${best}` : ""}</p>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-[#d23a2e] px-3 py-2 text-sm font-bold text-white">
          เล่น <Icon name="right" size={16} />
        </span>
      </div>
      <div className="relative h-2.5 bg-[#5a2a24]" />
    </Link>
  );
}
