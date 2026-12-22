"use client";

import { useEffect, useRef, useState } from "react";

const TOTAL = 100_000;

/** The slider is logarithmic (1 … 100,000), rounded to two significant digits. */
function held(slider: number): number {
  if (slider <= 0) return 0;
  const n = Math.round(10 ** (slider / 20));
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1);
  return Math.min(TOTAL, Math.round(n / unit) * unit);
}

function draw(canvas: HTMLCanvasElement, box: HTMLElement, n: number) {
  const c = canvas.getContext("2d");
  const pad = getComputedStyle(box);
  const width = box.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight);
  if (!c || width <= 0) return; // hidden page
  const ratio = devicePixelRatio || 1;
  const [cols, rows] = width < 640 ? [250, 400] : [500, 200]; // both exactly 100,000
  const p = Math.max(2, Math.floor((width * ratio) / cols)); // whole device pixels keep the grid even
  if (canvas.width !== cols * p || canvas.height !== rows * p) {
    canvas.width = cols * p;
    canvas.height = rows * p;
    canvas.style.width = `${(cols * p) / ratio}px`;
  }
  const dot = Math.max(1, p - Math.max(1, Math.round(p * 0.38)));
  const full = Math.floor(n / rows);
  const part = n % rows;
  c.fillStyle = "#06120d";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = "#0e5638";
  c.fillRect(0, 0, full * p, canvas.height);
  c.fillRect(full * p, 0, p, part * p);
  for (const lit of [false, true]) {
    c.fillStyle = lit ? "#5cf5b0" : "#4b6458";
    for (let x = 0; x < cols; x++)
      for (let y = 0; y < rows; y++) if ((x < full || (x === full && y < part)) === lit) c.fillRect(x * p, y * p, dot, dot);
  }
}

export function SupplyDots() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [slider, setSlider] = useState(74);
  const n = held(slider);

  useEffect(() => {
    const el = canvas.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    draw(el, box, n);
    let width = box.clientWidth;
    const watch = new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      draw(el, box, n);
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, [n]);

  return (
    <article className="tile dark dots w12">
      <header><h3>100,000 dots. <span>That is every ASDT there will ever be, and nobody can add one. Not even us.</span></h3></header>
      <canvas ref={canvas} role="img" aria-label="100,000 dots, one for each ASDT" />
      <label className="hold">
        <output>You hold <b>{n.toLocaleString("en-US")}</b></output>
        <input type="range" min={0} max={100} value={slider} onChange={(e) => setSlider(Number(e.target.value))} aria-label="How many ASDT you hold" aria-valuetext={`${n.toLocaleString("en-US")} ASDT`} />
        <span>{n >= TOTAL ? "All of them" : `${Number((n / 1000).toPrecision(2))}% of all of them`}</span>
      </label>
    </article>
  );
}
