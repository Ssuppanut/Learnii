"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";

/** Shown on every page while the latest progress exists only in memory. One row in lessons and games, where space is short. */
export function SaveNotice({ compact }: { compact: boolean }) {
  const { saveFailed } = useStore();
  if (!saveFailed) return null;
  if (compact)
    return (
      <div role="alert" className="mx-auto flex max-w-lg items-center justify-between gap-2 border-b-2 border-bad bg-bad-tint px-4 text-sm">
        <p className="font-semibold text-bad">บันทึกลงเครื่องไม่ได้</p>
        <Link href="/me#backup" className="inline-flex min-h-[44px] shrink-0 items-center font-semibold underline underline-offset-4">
          เก็บเป็นไฟล์
        </Link>
      </div>
    );
  return (
    <div role="alert" className="mx-auto max-w-lg border-b-2 border-bad bg-bad-tint px-4 py-3 text-sm">
      <p className="font-semibold text-bad">บันทึกความคืบหน้าลงเครื่องไม่ได้</p>
      <p className="mt-0.5">พื้นที่อาจเต็ม หรือเบราว์เซอร์ปิดการเก็บข้อมูล ถ้าปิดแอปตอนนี้ สิ่งที่เพิ่งเรียนจะหาย</p>
      <Link href="/me#backup" className="inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4">
        เก็บเป็นไฟล์สำรอง
      </Link>
    </div>
  );
}
