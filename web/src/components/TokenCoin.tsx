"use client";

import { useEffect, useRef } from "react";

import { env } from "@/lib/config/env";
import { FIRST_TOKENS } from "@/lib/landing/first-tokens";
import { strikeToken } from "@/lib/landing/strike-token";

import { Pic } from "./landing/bits";
import { cx } from "./ui/primitives";

const drawn = new Map<string, string>(FIRST_TOKENS.map((t) => [t.address, t.symbol]));
if (env.tokenAddress) drawn.set(env.tokenAddress.toLowerCase(), "asdt");

/** A token as an object: its first letter, in the color of its address. `pixels` is the drawing size, className the shown one. */
export function TokenCoin({ symbol, seed, pixels = 320, className }: { symbol: string; seed: string; pixels?: number; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const picture = drawn.get(seed.toLowerCase());

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let live = true;
    void document.fonts.ready.then(() => live && strikeToken(el, symbol, seed));
    return () => { live = false; };
  }, [symbol, seed]);

  if (picture) return <Pic name={picture} size={pixels} className={cx("shrink-0", className)} />;
  return <canvas ref={canvas} width={pixels} height={pixels} aria-hidden className={cx("shrink-0", className)} />;
}
