"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import type { FirstToken } from "@/lib/landing/first-tokens";

import { Pic } from "./bits";

const HOLD = 2600; // ms each token rests at the front
const LOOPS = 2; // the arc needs about 18 cards; copies are hidden from assistive tech

/**
 * Cards on a circle, traveling left to right. Left of the front they are filled-in forms; at the front they become
 * the token. The effect writes data-side and --a straight to the DOM: it runs every frame, so React stays out of it.
 */
export function TokenArc({ tokens }: { tokens: readonly FirstToken[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [front, setFront] = useState(0);
  const n = tokens.length * LOOPS;

  useEffect(() => {
    const el = root.current;
    const list = el?.querySelector("ul");
    if (!el || !list) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const cards = [...list.children] as HTMLElement[];
    const unit = 360 / n;
    let angle = 0, target = 0, velocity = 0, drag: number | null = null;
    let taken = false, seen = false, rest = 0, last = 0, shown = -1, raf = 0;

    const place = () => {
      list.style.setProperty("--a", `${angle.toFixed(3)}deg`);
      const f = ((Math.round(angle / unit) % n) + n) % n;
      if (f === shown) return;
      shown = f;
      cards.forEach((card, i) => {
        let d = (i - f + n) % n;
        if (d > n / 2) d -= n;
        card.dataset.side = d === 0 ? "front" : d > 0 ? "before" : "after";
      });
      setFront(f % tokens.length);
    };
    const step = (d: number) => {
      target = (Math.round(target / unit) + d) * unit;
      if (calm.matches) { angle = target; place(); }
    };
    const frame = (t: number) => {
      const dt = Math.min(50, t - last);
      last = t;
      if (!seen) return;
      raf = requestAnimationFrame(frame);
      if (drag !== null) return;
      if (!taken && !calm.matches && t > rest) { step(1); rest = t + HOLD; }
      angle += (target - angle) * (1 - Math.exp(-dt / 150));
      place();
    };
    const key = (e: KeyboardEvent) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      if (!taken) target = angle;
      taken = true;
      step(d);
    };
    const down = (e: PointerEvent) => { drag = e.clientX; velocity = 0; el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (drag === null) return;
      velocity = (e.clientX - drag) * 0.13;
      angle += velocity;
      drag = e.clientX;
      place();
    };
    const up = () => {
      if (drag === null) return;
      drag = null;
      taken = true;
      target = Math.round((angle + velocity * 7) / unit) * unit;
      if (calm.matches) { angle = target; place(); }
    };
    const watch = new IntersectionObserver(([e]) => {
      const was = seen;
      seen = e.isIntersecting;
      if (seen && !was) {
        last = performance.now();
        rest = last + HOLD + 800;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      }
    });

    place();
    const ready = setTimeout(() => el.classList.add("ready"), 60); // before .ready, faces change without a transition
    watch.observe(el);
    el.addEventListener("keydown", key);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      clearTimeout(ready);
      cancelAnimationFrame(raf);
      watch.disconnect();
      el.classList.remove("ready");
      el.removeEventListener("keydown", key);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [n, tokens.length]);

  const now = tokens[front];
  return (
    <>
      <div ref={root} className="arc" style={{ "--n": n } as CSSProperties} tabIndex={0} role="group" aria-roledescription="carousel" aria-label="The first nine tokens made here">
        <ul>
          {Array.from({ length: n }, (_, i) => {
            const t = tokens[i % tokens.length];
            const copy = i >= tokens.length;
            return (
              <li key={i} style={{ "--i": -i } as CSSProperties} data-side={i === 0 ? "front" : i <= n / 2 ? "before" : "after"} aria-hidden={copy || undefined} inert={copy}>
                <div className="mint">
                  <div className={`card form ${["", "pale", "dark"][(i % tokens.length) % 3]}`}>
                    <dl>
                      <div><dt>Name</dt><dd>{t.name}</dd></div>
                      <div><dt>Symbol</dt><dd>{t.symbol}</dd></div>
                      <div><dt>Supply</dt><dd>{t.supply}</dd></div>
                    </dl>
                  </div>
                  <div className="tok"><Pic name={t.symbol} alt={`${t.symbol} token`} /><span className="tag">{t.symbol}</span></div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="under"><b>{now.name}</b> {now.supply} {now.symbol}<span className="made">, made {now.made}</span></p>
    </>
  );
}
