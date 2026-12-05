"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Hand } from "lucide-react";
import { Logo } from "@/components/Logo";
import type { KompasBesturing } from "./Kompas3D";

// Three.js pas laden als de pagina er al staat: de site blijft snel
const Kompas3D = dynamic(() => import("./Kompas3D"), {
  ssr: false,
  loading: () => <Reserve />,
});

function Reserve() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <Logo className="h-48 w-48 text-white/80 sm:h-64 sm:w-64" />
    </div>
  );
}

export interface Stap {
  label: string;
  titel: string;
  tekst: string;
  knoppen?: { label: string; href: string; hoofd?: boolean }[];
}

/**
 * Scrollverhaal met een 3D-kompas, zoals de 3D-websites met een "film die meescrolt".
 * De sectie is een paar schermen hoog; het kompas staat vast in beeld terwijl je scrolt,
 * draait mee, en per stap verschijnt een andere tekst.
 */
export function KompasVerhaal({ stappen }: { stappen: Stap[] }) {
  const sectie = useRef<HTMLElement>(null);
  const besturing = useRef<KompasBesturing>({ voortgang: 0, naaldDoel: null, rustig: false });
  const [stap, setStap] = useState(0);
  const [zichtbaar, setZichtbaar] = useState(true);
  const [gesleept, setGesleept] = useState(false);

  useEffect(() => {
    const rustig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    besturing.current.rustig = rustig;
    const el = sectie.current;
    if (!el) return;

    let frame = 0;
    const meet = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const bereik = r.height - window.innerHeight;
      const p = bereik > 0 ? Math.min(1, Math.max(0, -r.top / bereik)) : 0;
      besturing.current.voortgang = p;
      setStap(Math.min(stappen.length - 1, Math.floor(p * stappen.length * 0.999)));
    };
    const opScroll = () => {
      if (!frame) frame = requestAnimationFrame(meet);
    };
    meet();
    window.addEventListener("scroll", opScroll, { passive: true });
    window.addEventListener("resize", opScroll);

    // Niet tekenen als het kompas niet in beeld is (scheelt batterij)
    const io = new IntersectionObserver(([e]) => setZichtbaar(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => {
      window.removeEventListener("scroll", opScroll);
      window.removeEventListener("resize", opScroll);
      cancelAnimationFrame(frame);
      io.disconnect();
    };
  }, [stappen.length]);

  // De naald volgt de muis (alleen met een muis, niet op een touchscreen)
  const volgMuis = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    besturing.current.naaldDoel = Math.hypot(dx, dy) > 30 ? Math.atan2(dx, -dy) : null;
  };

  return (
    <section
      ref={sectie}
      className="volle-breedte relative -mt-5 sm:-mt-8"
      style={{ height: `${100 + stappen.length * 70}svh` }}
      aria-label="Introductie"
    >
      <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] h-[calc(100svh-4rem-env(safe-area-inset-top))] overflow-hidden bg-[radial-gradient(120%_90%_at_70%_40%,#24318f_0%,#121845_45%,#07080b_100%)] text-white">
        {/* Zachte lichtvlekken op de achtergrond */}
        <div
          className="pointer-events-none absolute -left-40 top-1/3 h-96 w-96 rounded-full bg-[#2541ff] opacity-25 blur-[120px]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-[#ff4d2e] opacity-15 blur-[120px]"
          aria-hidden
        />

        <div className="relative mx-auto grid h-full max-w-6xl grid-rows-[auto_1fr] px-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:grid-rows-1 lg:items-center lg:pb-0">
          {/* Tekst per stap */}
          <div className="relative z-10 min-h-[15rem] pt-8 sm:min-h-[17rem] lg:min-h-0 lg:pt-0">
            {stappen.map((s, i) => (
              <div
                key={s.titel}
                aria-hidden={i !== stap}
                className={`transition-all duration-500 ease-out lg:absolute lg:inset-x-0 lg:top-1/2 lg:-translate-y-1/2 ${
                  i === stap
                    ? "relative opacity-100 lg:translate-x-0"
                    : "pointer-events-none absolute inset-x-0 top-8 translate-y-3 opacity-0 lg:top-1/2"
                }`}
              >
                <p className="text-sm font-semibold text-[#9fb0ff]">
                  {i + 1} / {stappen.length} · {s.label}
                </p>
                <h1 className="mt-3 max-w-xl text-[40px] font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
                  {s.titel}
                </h1>
                <p className="mt-4 max-w-md text-base leading-relaxed text-white/75 sm:text-lg">{s.tekst}</p>
                {s.knoppen && (
                  <div className="mt-7 flex flex-wrap gap-3">
                    {s.knoppen.map((k) => (
                      <Link
                        key={k.href}
                        href={k.href}
                        tabIndex={i === stap ? 0 : -1}
                        className={`inline-flex min-h-12 items-center gap-2 rounded-md px-5 font-semibold ${
                          k.hoofd
                            ? "bg-brand text-white hover:bg-brand-2"
                            : "bg-white/10 backdrop-blur hover:bg-white/20"
                        }`}
                      >
                        {k.label} {k.hoofd && <ArrowRight className="h-4 w-4" />}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Het 3D-kompas */}
          <div
            className="relative h-full min-h-0"
            onPointerMove={volgMuis}
            onPointerLeave={() => (besturing.current.naaldDoel = null)}
            onPointerDown={() => setGesleept(true)}
          >
            <Kompas3D besturing={besturing} actief={zichtbaar} />
            <p
              className={`pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 lg:flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/80 backdrop-blur transition-opacity duration-500 ${gesleept ? "opacity-0" : "opacity-100"}`}
            >
              <Hand className="h-3.5 w-3.5" /> Sleep om het kompas te draaien
            </p>
          </div>
        </div>

        {/* Voortgang: stipjes */}
        <div className="absolute right-4 top-1/2 hidden -translate-y-1/2 flex-col gap-2 sm:flex" aria-hidden>
          {stappen.map((s, i) => (
            <span
              key={s.titel}
              className={`w-1.5 rounded-full transition-all duration-300 ${i === stap ? "h-6 bg-white" : "h-1.5 bg-white/35"}`}
            />
          ))}
        </div>
        {stap === 0 && (
          <p className="pointer-events-none absolute bottom-5 left-1/2 hidden -translate-x-1/2 text-xs text-white/50 lg:block">
            Scroll verder
          </p>
        )}
      </div>
    </section>
  );
}
