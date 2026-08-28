"use client";

import { useRouter } from "next/navigation";
import { ReactNode } from "react";
import { ChevronLeft } from "./icons";

export default function PageHeader({
  title,
  subtitle,
  back,
  backHref,
  right,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  backHref?: string;
  right?: ReactNode;
}) {
  const router = useRouter();
  return (
    <div className={`phead${back ? "" : " flush"}`}>
      {back && (
        <button
          className="back"
          aria-label="ย้อนกลับ"
          onClick={() => (backHref ? router.push(backHref) : router.back())}
        >
          <ChevronLeft width={20} height={20} />
        </button>
      )}
      <div style={{ flex: 1 }}>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}
