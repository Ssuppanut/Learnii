"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { LessonRunner } from "@/components/LessonRunner";

/** One static page for every lesson (/lesson?id=4), so a single cached copy works offline. */
export default function LessonPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <FromAddress />
    </Suspense>
  );
}

function FromAddress() {
  return <LessonRunner id={useSearchParams().get("id")} />;
}
