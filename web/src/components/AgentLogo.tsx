import type { AgentId } from "@/lib/build/spec";

// Unmodified files from each maker's brand page or repository. Claude Code's official logo is the Claude spark plus its name.
// Grok Build (cursor.svg, its logo since before the rename) and OpenCode ship with their own background; the other two get some padding on the white tile.
const PADDED: Partial<Record<AgentId, string>> = { "claude-code": "p-[3px]", antigravity: "p-px" };

/** Decorative: always shown next to the agent's name. */
export function AgentLogo({ id }: { id: AgentId }) {
  return (
    <span aria-hidden="true" className="inline-block size-6 shrink-0 overflow-hidden rounded-[6px] bg-white">
      {/* eslint-disable-next-line @next/next/no-img-element -- small static SVG */}
      <img src={`/agents/${id}.svg`} alt="" width={24} height={24} className={`block size-full ${PADDED[id] ?? ""}`} />
    </span>
  );
}
