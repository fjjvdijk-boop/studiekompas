"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Compass, Hand } from "lucide-react";
import { useKompasSensor } from "@/lib/sensor";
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
  knoppen?: { label: string; href: string; hoofd?: boolean; /** Korter label voor smalle telefoons */ kort?: string }[];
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
  // Op de telefoon: het kompas wijst naar het echte noorden en kantelt mee met je telefoon
  const sensor = useKompasSensor((d) => {
    besturing.current.kantel = d.kantel;
    if (d.kop !== null) besturing.current.naaldDoel = d.kop;
  });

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
      data-vast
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

        {/* Telefoon: voortgang als story-streepjes bovenin, en de kompas-knop */}
        <div className="absolute inset-x-4 top-3 z-20 flex items-center gap-3 lg:hidden">
          <div className="flex flex-1 gap-1" aria-hidden>
            {stappen.map((s, i) => (
              <span key={s.titel} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                <span
                  className="block h-full bg-white transition-all duration-300"
                  style={{ width: i < stap ? "100%" : i === stap ? "100%" : "0%", opacity: i <= stap ? 1 : 0 }}
                />
              </span>
            ))}
          </div>
          {sensor.beschikbaar && (
            <button
              type="button"
              onClick={() => void sensor.zetAan()}
              disabled={sensor.aan}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white/12 px-3 text-xs font-semibold backdrop-blur-md disabled:bg-white/20"
            >
              <Compass className={`h-3.5 w-3.5 ${sensor.aan ? "text-[#7dffb0]" : ""}`} />
              {sensor.aan ? "Echt noorden" : "Zet je kompas aan"}
            </button>
          )}
        </div>
        {sensor.fout && (
          <p className="absolute inset-x-4 top-14 z-20 rounded-lg bg-black/50 px-3 py-2 text-xs lg:hidden">
            {sensor.fout}
          </p>
        )}

        <div className="relative mx-auto h-full max-w-6xl px-4 sm:px-6 lg:grid lg:grid-cols-[1fr_1.1fr] lg:items-center">
          {/* Het 3D-kompas: op de telefoon groot bovenin het scherm */}
          <div
            className="absolute inset-x-0 bottom-[44%] top-8 sm:bottom-[40%] [@media(max-height:720px)]:bottom-[50%] [@media(max-height:720px)]:top-6 lg:relative lg:inset-auto lg:order-2 lg:h-full"
            onPointerMove={volgMuis}
            onPointerLeave={() => {
              if (!sensor.aan) besturing.current.naaldDoel = null;
            }}
            onPointerDown={() => setGesleept(true)}
          >
            <Kompas3D besturing={besturing} actief={zichtbaar} />
            <p
              className={`pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/80 backdrop-blur transition-opacity duration-500 lg:flex ${gesleept ? "opacity-0" : "opacity-100"}`}
            >
              <Hand className="h-3.5 w-3.5" /> Sleep om het kompas te draaien
            </p>
          </div>

          {/* Tekst per stap: op de telefoon onderin, als een app */}
          <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#07080b] via-[#07080b]/85 to-transparent px-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] pt-16 sm:px-6 lg:relative lg:order-1 lg:bg-none lg:p-0">
            <div className="relative min-h-[12.5rem] lg:min-h-0 [@media(max-height:720px)]:min-h-[11rem]">
              {stappen.map((s, i) => (
                <div
                  key={s.titel}
                  aria-hidden={i !== stap}
                  className={`transition-all duration-500 ease-out lg:absolute lg:inset-x-0 lg:top-1/2 lg:-translate-y-1/2 ${
                    i === stap
                      ? "relative translate-y-0 opacity-100"
                      : "pointer-events-none absolute inset-x-0 bottom-0 translate-y-4 opacity-0 lg:bottom-auto"
                  }`}
                >
                  <p className="text-xs font-semibold text-[#9fb0ff] sm:text-sm">
                    <span className="hidden lg:inline">
                      {i + 1} / {stappen.length} ·{" "}
                    </span>
                    {s.label}
                  </p>
                  <h1 className="mt-2 max-w-xl text-[32px] font-bold leading-[1.05] tracking-tight sm:text-5xl lg:mt-3 lg:text-7xl [@media(max-height:720px)]:text-[28px]">
                    {s.titel}
                  </h1>
                  <p className="mt-2.5 line-clamp-3 max-w-md text-[15px] leading-relaxed text-white/75 sm:text-lg lg:mt-4 lg:line-clamp-none [@media(max-height:720px)]:line-clamp-2">
                    {s.tekst}
                  </p>
                  {s.knoppen && (
                    <div className="mt-5 flex gap-2.5 lg:mt-7 lg:gap-3">
                      {s.knoppen.map((k) => (
                        <Link
                          key={k.href}
                          href={k.href}
                          tabIndex={i === stap ? 0 : -1}
                          className={`inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-[15px] font-semibold sm:px-5 sm:text-base lg:rounded-md ${
                            k.hoofd
                              ? "flex-1 bg-brand text-white shadow-[0_10px_30px_-10px_#2541ff] hover:bg-brand-2 lg:flex-none"
                              : "bg-white/10 backdrop-blur hover:bg-white/20"
                          }`}
                        >
                          {k.kort ? (
                            <>
                              <span className="min-[400px]:hidden">{k.kort}</span>
                              <span className="hidden min-[400px]:inline">{k.label}</span>
                            </>
                          ) : (
                            k.label
                          )}{" "}
                          {k.hoofd && <ArrowRight className="h-4 w-4" />}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Desktop: voortgang als stipjes rechts */}
        <div className="absolute right-4 top-1/2 hidden -translate-y-1/2 flex-col gap-2 lg:flex" aria-hidden>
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
