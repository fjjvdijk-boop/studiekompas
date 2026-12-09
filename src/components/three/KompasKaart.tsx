"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Compass, Navigation } from "lucide-react";
import { Logo } from "@/components/Logo";
import { peiling, plaatsNaam, plaatsSlug, reistijd, reistijdTekst, windrichting } from "@/lib/bereken";
import { tril } from "@/lib/app";
import { useData } from "@/lib/data-client";
import { useResultaten } from "@/lib/resultaten";
import { useKompasSensor } from "@/lib/sensor";
import { useStore } from "@/lib/store";
import type { KompasBesturing } from "./Kompas3D";

const Kompas3D = dynamic(() => import("./Kompas3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center">
      <Logo className="h-32 w-32 text-white/70" />
    </div>
  ),
});

const KLEUREN = ["#ff4d2e", "#5b7cff", "#22c58b"];

interface Doel {
  titel: string;
  sub: string;
  stad: string;
  minuten: number;
  schatting: boolean;
  hoek: number;
  href: string;
}

/**
 * "Jouw kompas": een echt 3D-kompas dat wijst naar je beste matches (of de dichtstbijzijnde universiteiten),
 * vanaf je eigen woonplaats. Met de sensor van je telefoon draait de wijzerplaat mee met de echte richting.
 */
export function KompasKaart() {
  const data = useData();
  const resultaten = useResultaten();
  const { profiel, geladen } = useStore();
  const [gekozen, setGekozen] = useState(0);
  const [zichtbaar, setZichtbaar] = useState(true);
  const [kop, setKop] = useState<number | null>(null);
  const kaart = useRef<HTMLElement>(null);
  const besturing = useRef<KompasBesturing>({ voortgang: 0, naaldDoel: null, rustig: false, doelen: [], gekozen: 0 });
  const sensor = useKompasSensor((d) => {
    besturing.current.kop = d.kop;
    besturing.current.kantel = d.kantel;
    setKop(d.kop);
  });

  const metTest = geladen && profiel.vragenlijstKlaar;
  const thuis = profiel.woonplaats;

  const doelen = useMemo<Doel[]>(() => {
    if (!data || !resultaten) return [];
    if (metTest) {
      // Je beste matches, elk in een andere stad (anders vallen de pinnen op elkaar)
      const steden = new Set<string>();
      return [...resultaten]
        .filter((r) => r.match.toelaatbaar)
        .sort((a, b) => b.match.score - a.match.score || a.reistijd - b.reistijd)
        .filter((r) => (steden.has(r.opleiding.plaats.naam) ? false : (steden.add(r.opleiding.plaats.naam), true)))
        .slice(0, 3)
        .map((r) => ({
          titel: r.opleiding.naam,
          sub: `${r.opleiding.instelling.naam} · ${r.match.score}% match`,
          stad: plaatsNaam(r.opleiding.plaats.naam),
          minuten: r.reistijd,
          schatting: r.reistijdSchatting,
          hoek: peiling(thuis, r.opleiding.plaats),
          href: `/opleiding/${r.opleiding.id}`,
        }));
    }
    // Zonder test: de dichtstbijzijnde universiteitssteden
    const aantal = new Map<string, number>();
    for (const o of data.opleidingen) aantal.set(o.plaats.naam, (aantal.get(o.plaats.naam) ?? 0) + 1);
    return data.plaatsen
      .filter((p) => (aantal.get(p.naam) ?? 0) >= 3)
      .map((p) => ({ p, r: reistijd(thuis, p) }))
      .sort((a, b) => a.r.minuten - b.r.minuten)
      .slice(0, 3)
      .map(({ p, r }) => ({
        titel: plaatsNaam(p.naam),
        sub: `${aantal.get(p.naam)} bachelors`,
        stad: plaatsNaam(p.naam),
        minuten: r.minuten,
        schatting: r.schatting,
        hoek: peiling(thuis, p),
        href: `/plaats/${plaatsSlug(p.naam)}`,
      }));
  }, [data, resultaten, metTest, thuis]);

  // Het 3D-kompas bijwerken zonder het opnieuw te tekenen
  useEffect(() => {
    besturing.current.doelen = doelen.map((d, i) => ({ hoek: d.hoek, kleur: KLEUREN[i] }));
    besturing.current.gekozen = Math.min(gekozen, Math.max(0, doelen.length - 1));
  }, [doelen, gekozen]);

  useEffect(() => {
    besturing.current.rustig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = kaart.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setZichtbaar(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const doel = doelen[Math.min(gekozen, doelen.length - 1)];
  // Met de sensor: hoeveel moet je nog draaien om richting het doel te kijken?
  const draaiNog =
    doel && kop !== null
      ? Math.round((Math.atan2(Math.sin(doel.hoek + kop), Math.cos(doel.hoek + kop)) * 180) / Math.PI)
      : null;

  return (
    <section
      ref={kaart}
      data-vast
      className="relative overflow-hidden rounded-[28px] bg-[radial-gradient(130%_100%_at_50%_0%,#2a3aa8_0%,#141a52_45%,#07080b_100%)] text-white shadow-[0_30px_60px_-30px_rgba(37,65,255,0.6)]"
    >
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#ff4d2e] opacity-20 blur-[90px]"
        aria-hidden
      />
      <div className="relative grid lg:grid-cols-[1.1fr_1fr] lg:items-center">
        {/* Kop + 3D */}
        <div>
          <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9fb0ff]">Jouw kompas</p>
              <p className="mt-0.5 text-sm text-white/70">
                Vanaf {thuis.naam}
                <span className="hidden sm:inline">
                  {" "}
                  · {metTest ? "je beste matches" : "dichtstbijzijnde universiteiten"}
                </span>
              </p>
            </div>
            {sensor.beschikbaar && (
              <button
                type="button"
                onClick={() => void sensor.zetAan()}
                disabled={sensor.aan}
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/12 px-3.5 text-xs font-semibold backdrop-blur-md disabled:bg-[#22c58b]/25"
              >
                <Compass className={`h-4 w-4 ${sensor.aan ? "text-[#7dffb0]" : ""}`} />
                {sensor.aan ? "Echt noorden" : "Kompas aan"}
              </button>
            )}
          </div>
          <div className="relative h-[290px] sm:h-[340px] lg:h-[400px]" aria-hidden={!doel}>
            <Kompas3D besturing={besturing} actief={zichtbaar} />
          </div>
        </div>

        {/* Doelen */}
        <div className="px-5 pb-5 sm:px-7 sm:pb-7 lg:py-7 lg:pl-0">
          {doel ? (
            <>
              <div className="flex items-start gap-3">
                <span
                  className="mt-1.5 h-3 w-3 shrink-0 rounded-full ring-4 ring-white/10"
                  style={{ background: KLEUREN[gekozen] }}
                />
                <div className="min-w-0">
                  <p className="text-[13px] text-white/60">
                    De naald wijst naar {metTest ? `match ${gekozen + 1}` : "de dichtstbijzijnde"}:
                  </p>
                  <h2 className="text-2xl font-bold leading-tight tracking-tight sm:text-[28px]">{doel.titel}</h2>
                  <p className="mt-0.5 text-sm text-white/70">
                    {doel.stad} · {doel.sub}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5">
                  <Navigation
                    className="h-3.5 w-3.5"
                    style={{ transform: `rotate(${(doel.hoek * 180) / Math.PI}deg)` }}
                  />
                  Richting {windrichting(doel.hoek)}
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1.5">
                  {doel.schatting ? "± " : ""}
                  {reistijdTekst(doel.minuten)} reizen
                </span>
              </div>
              {draaiNog !== null && (
                <p className="mt-3 rounded-xl bg-[#22c58b]/15 px-3 py-2 text-sm text-[#b6ffd9]" role="status">
                  {Math.abs(draaiNog) < 12
                    ? `Recht voor je! Daar ligt ${doel.stad}.`
                    : `Draai ${Math.abs(draaiNog)}° naar ${draaiNog > 0 ? "rechts" : "links"} om richting ${doel.stad} te kijken.`}
                </p>
              )}

              <ul className="mt-5 space-y-2" role="list">
                {doelen.map((d, i) => (
                  <li key={d.href}>
                    <button
                      type="button"
                      aria-pressed={gekozen === i}
                      onClick={() => {
                        tril(8);
                        setGekozen(i);
                      }}
                      className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                        gekozen === i ? "bg-white/15 ring-1 ring-white/25" : "bg-white/5 hover:bg-white/10"
                      }`}
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: KLEUREN[i] }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold">{d.titel}</span>
                        <span className="block truncate text-xs text-white/60">{metTest ? d.stad : d.sub}</span>
                      </span>
                      <span className="shrink-0 text-xs text-white/70 tabular">
                        {d.schatting ? "± " : ""}
                        {reistijdTekst(d.minuten)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex gap-2.5">
                <Link
                  href={doel.href}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-white font-semibold text-[#0b0d12] hover:bg-white/90"
                >
                  Bekijk {metTest ? "opleiding" : "stad"} <ArrowRight className="h-4 w-4" />
                </Link>
                {!metTest && (
                  <Link
                    href="/vragenlijst"
                    className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-brand font-semibold text-white hover:bg-brand-2"
                  >
                    Doe de test
                  </Link>
                )}
              </div>
              {!metTest && (
                <p className="mt-3 text-xs text-white/55">Na de studietest wijst je kompas naar jouw beste matches.</p>
              )}
            </>
          ) : (
            <div className="h-48 animate-pulse rounded-2xl bg-white/5" />
          )}
        </div>
      </div>
    </section>
  );
}
