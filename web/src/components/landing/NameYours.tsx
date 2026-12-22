"use client";

import { useEffect, useId, useRef, useState } from "react";

import { strikeToken } from "@/lib/landing/strike-token";
import { RULES, symbolWarning, validateSymbol } from "@/lib/token/create-rules";

import { Pic, Pill } from "./bits";

function hint(symbol: string): string {
  if (!symbol) return `Try a symbol, ${RULES.minSymbol} to ${RULES.maxSymbol} letters or numbers`;
  if (symbol.length < RULES.minSymbol) return "One more letter";
  return validateSymbol(symbol) ?? (symbolWarning(symbol) ? `${symbol} is a well-known token. Pick something of your own` : `${symbol} is allowed. The real one gets its color from its address`);
}

/** Type a symbol and see it as a token. A preview only: nothing is created until /create. */
export function NameYours() {
  const id = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const symbol = typed || "ROBO";

  useEffect(() => {
    const el = canvas.current;
    if (typed === null || !el) return;
    let live = true;
    void document.fonts.ready.then(() => {
      if (!live) return;
      strikeToken(el, symbol);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        el.animate([{ transform: "scale(.88) rotate(-5deg)" }, { transform: "none" }], { duration: 500, easing: "cubic-bezier(.2,.9,.25,1.3)" });
    });
    return () => { live = false; };
  }, [typed, symbol]);

  return (
    <>
      <div className="name">
        <label className="sr-only" htmlFor={id}>Token symbol</label>
        <input id={id} placeholder="ROBO" maxLength={RULES.maxSymbol} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={typed ?? ""} onChange={(e) => setTyped(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
        <Pill href="/create">Create a token</Pill>
      </div>
      <p className="rule" role="status">{hint(typed ?? "")}</p>
      <div className="yours">
        {typed === null && <Pic name="rct" lazy />}
        <canvas ref={canvas} width={660} height={660} aria-hidden />
        <span className="tag">{symbol}</span>
      </div>
    </>
  );
}
