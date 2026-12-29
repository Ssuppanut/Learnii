"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { SoundLessons } from "@/components/SoundLesson";

export default function SoundsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <FromAddress />
    </Suspense>
  );
}

function FromAddress() {
  return <SoundLessons id={useSearchParams().get("id")} />;
}
