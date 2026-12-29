import type { ReactNode } from "react";

export function PageHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <header className="flex items-end justify-between px-4 pb-3 pt-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      {right}
    </header>
  );
}
