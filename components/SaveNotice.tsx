"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";

/** Shown on every page while the latest progress exists only in memory. */
export function SaveNotice() {
  const { saveFailed } = useStore();
  if (!saveFailed) return null;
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
