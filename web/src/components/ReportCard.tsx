import type { CheckItem, Level } from "@/lib/build/checks";

import { cx } from "./ui/primitives";

const ICON: Record<Level, string> = { pass: "✓", info: "i", warn: "!", fail: "✕" };
const TONE: Record<Level, string> = {
  pass: "bg-accent text-accent-ink",
  info: "bg-surface-2 text-ink-2",
  warn: "bg-[#ffc861] text-ink",
  fail: "bg-bad text-white",
};

export function ReportCard({ items, testId = "report-card" }: { items: CheckItem[]; testId?: string }) {
  return (
    <ul data-testid={testId} className="divide-y divide-line rounded-cell bg-canvas">
      {items.map((i) => (
        <li key={i.id} data-level={i.level} className="flex items-start gap-3.5 px-4 py-3.5 text-base">
          <span aria-hidden className={cx("mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold", TONE[i.level])}>
            {ICON[i.level]}
          </span>
          <div className="min-w-0">
            <p className="text-ink">
              <span className="sr-only">{i.level}: </span>
              {i.label}
            </p>
            {i.detail && <p className="mt-0.5 text-[15px] break-words text-ink-3">{i.detail}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
