import type { ReactNode } from "react";

export function PageHeader({ title, zh, right }: { title: string; zh?: string; right?: ReactNode }) {
  return (
    <header className="flex items-end justify-between px-4 pb-3 pt-6">
      <div>
        {zh && <p className="font-han text-sm font-medium text-brand">{zh}</p>}
        <h1 className="text-2xl font-bold">{title}</h1>
      </div>
      {right}
    </header>
  );
}
