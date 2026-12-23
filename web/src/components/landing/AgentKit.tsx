"use client";

import { useState } from "react";

import { AgentLogo } from "@/components/AgentLogo";
import type { AgentId } from "@/lib/build/spec";

const FILES = ["SPEC.md", "PROMPTS.md", "SECURITY-CHECKLIST.md", "test/…acceptance.ts"];
const MORE = ["scripts/deploy.ts", "scripts/verify.mjs", "hardhat.config.ts"];

export function AgentKit({ agents }: { agents: { id: AgentId; label: string; file: string; count: number }[] }) {
  const [id, setId] = useState(agents[0].id);
  const agent = agents.find((a) => a.id === id) ?? agents[0];
  return (
    <>
      <div className="agents" role="group" aria-label="Your agent">
        {agents.map((a) => (
          <button key={a.id} type="button" aria-pressed={a.id === id} onClick={() => setId(a.id)}><AgentLogo id={a.id} />{a.label}</button>
        ))}
      </div>
      <ul className="kit">
        <li className="own">{agent.file}</li>
        {FILES.map((f) => <li key={f}>{f}</li>)}
        {MORE.map((f) => <li key={f} className="more">{f}</li>)}
      </ul>
      <p className="kitnote">{agent.count} files in the kit. You run the deploy yourself, so your key never goes near the chat.</p>
    </>
  );
}
