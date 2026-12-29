import type { ReactNode } from "react";

/** One screen of a lesson: a title, the content, and the one main button at the bottom. */
export function Page({ title, children, action, onNext, disabled, second }: { title: string; children: ReactNode; action: string; onNext: () => void; disabled?: boolean; /** A quieter choice under the main button. */ second?: { label: string; onClick: () => void } }) {
  return (
    <>
      <h1 className="mt-3 text-2xl font-bold">{title}</h1>
      <div className="flex flex-1 flex-col justify-center py-5">{children}</div>
      <div className="sticky bottom-0 z-10 -mx-5 bg-paper px-5 pb-6 pt-3">
        <button onClick={onNext} disabled={disabled} className="btn-primary w-full py-4 text-lg">
          {action}
        </button>
        {second && (
          <button onClick={second.onClick} className="mt-1 min-h-[44px] w-full font-medium text-ink-soft underline underline-offset-4">
            {second.label}
          </button>
        )}
      </div>
    </>
  );
}
