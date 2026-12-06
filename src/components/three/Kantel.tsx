"use client";

import { useRef } from "react";

/**
 * 3D-kanteleffect: de kaart kantelt mee met je muis, met een lichtglans.
 * Alleen met een muis (niet op een touchscreen) en niet als je "minder beweging" hebt ingesteld.
 */
export function Kantel({
  children,
  className = "",
  max = 9,
}: {
  children: React.ReactNode;
  className?: string;
  max?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const beweeg = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (e.pointerType !== "mouse" && e.buttons === 0) return; // vinger: alleen terwijl je drukt
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width; // 0–1
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - y) * max * 2}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * max * 2}deg`);
    el.style.setProperty("--gx", `${x * 100}%`);
    el.style.setProperty("--gy", `${y * 100}%`);
    el.style.setProperty("--glans", "1");
  };
  const los = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--glans", "0");
  };

  return (
    <div className="[perspective:900px]">
      <div
        ref={ref}
        onPointerMove={beweeg}
        onPointerDown={beweeg}
        onPointerLeave={los}
        onPointerUp={los}
        onPointerCancel={los}
        className={`kantel relative ${className}`}
      >
        {children}
        <span className="kantel-glans" aria-hidden />
      </div>
    </div>
  );
}
