"use client";

import { useEffect, useRef, useState } from "react";

import { Pic } from "./bits";

// The states a transfer goes through in the dashboard. Rests on the last one.
const STEPS = [
  { label: "Ready to send", ms: 1500 },
  { label: "Confirm in wallet…", ms: 1700 },
  { label: "Waiting for confirmation", ms: 1900 },
  { label: "Sent 25 ASDT", ms: 3600 },
];

export function SendDemo() {
  const root = useRef<HTMLElement>(null);
  const [step, setStep] = useState(STEPS.length - 1);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!root.current) return;
    const watch = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    watch.observe(root.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!seen || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEPS[step].ms);
    return () => clearTimeout(t);
  }, [seen, step]);

  return (
    <article ref={root} className="tile scene send" data-step={step}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/landing/world.webp" alt="" width={2400} height={1500} loading="lazy" />
      <Pic name="asdt" size={1100} className="big" lazy />
      <h3>Send some</h3>
      <div className="inset">
        <div className="row"><span>To</span>Your friend’s wallet</div>
        <div className="row"><span>Amount</span>25 ASDT</div>
        <p className="step">{STEPS[step].label}</p>
      </div>
    </article>
  );
}
