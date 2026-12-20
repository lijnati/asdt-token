import type { CheckItem, Level } from "@/lib/build/checks";

import { cx } from "./ui/primitives";

const ICON: Record<Level, string> = { pass: "✓", info: "i", warn: "!", fail: "✕" };
const TONE: Record<Level, string> = {
  pass: "bg-accent/15 text-accent",
  info: "bg-surface-2 text-ink-2",
  warn: "bg-amber-500/15 text-amber-300",
  fail: "bg-red-500/15 text-red-300",
};

export function ReportCard({ items, testId = "report-card" }: { items: CheckItem[]; testId?: string }) {
  return (
    <ul data-testid={testId} className="divide-y divide-line rounded-xl border border-line">
      {items.map((i) => (
        <li key={i.id} data-level={i.level} className="flex items-start gap-3 px-4 py-3 text-sm">
          <span aria-hidden className={cx("mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold", TONE[i.level])}>
            {ICON[i.level]}
          </span>
          <div className="min-w-0">
            <p className="font-medium">
              <span className="sr-only">{i.level}: </span>
              {i.label}
            </p>
            {i.detail && <p className="mt-0.5 break-words text-ink-3">{i.detail}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
