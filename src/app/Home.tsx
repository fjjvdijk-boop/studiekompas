"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, ArrowUpRight, BedDouble, Compass, Search, Wallet } from "lucide-react";
import { HOOFDRICHTINGEN, SECTOR } from "@/data/sectoren";
import { KAMER_STAPPEN } from "@/data/kamers";
import { euro, kosten, plaatsNaam, plaatsSlug } from "@/lib/bereken";
import { geldplaatje } from "@/lib/duo";
import { useResultaten } from "@/lib/resultaten";
import { useStore } from "@/lib/store";
import type { Statistiek } from "@/lib/statistiek";
import { Foto } from "@/components/Foto";
import { SECTOR_FOTO, STAD_FOTO } from "@/data/fotos";
import { KaartSkelet, OpleidingKaart } from "@/components/OpleidingKaart";
import { Kop } from "@/components/ui";
import { InstallApp } from "@/components/InstallApp";
import { KompasKaart } from "@/components/three/KompasKaart";
import { Aftelklok } from "@/components/Aftelklok";
import { Kantel } from "@/components/three/Kantel";

const SNEL = [
  {
    href: "/vragenlijst",
    titel: "Studietest",
    tekst: "7 vragen, 4 minuten",
    icoon: Compass,
    kleur: "bg-brand text-white",
  },
  { href: "/zoeken", titel: "Zoeken", tekst: "Alle bachelors", icoon: Search, kleur: "bg-rood-soft text-rood" },
  { href: "/geld", titel: "Geld & DUO", tekst: "Wat kost het?", icoon: Wallet, kleur: "bg-groen-soft text-groen" },
  { href: "/kamer", titel: "Kamer", tekst: "Zo vind je er een", icoon: BedDouble, kleur: "bg-oranje-soft text-oranje" },
];

export function Home({ stat }: { stat: Statistiek }) {
  const resultaten = useResultaten();
  const { profiel, geladen } = useStore();

  const matches = useMemo(() => {
    if (!resultaten) return null;
    const gezien = new Set<string>();
    return [...resultaten]
      .filter((r) => r.match.toelaatbaar)
      .sort((a, b) => b.match.score - a.match.score || a.reistijd - b.reistijd)
      .filter((r) => (gezien.has(r.opleiding.naam) ? false : (gezien.add(r.opleiding.naam), true)))
      .slice(0, 3);
  }, [resultaten]);

  // Voorbeeld voor het geldblok: op kamer in Utrecht, met de gegevens uit je profiel
  const voorbeeld = useMemo(() => {
    const k = kosten(
      { soort: "wo", leerwegen: null },
      { naam: "Utrecht", provincie: "Utrecht", lat: 52.09, lng: 5.12 },
      100,
      { maxReistijd: 0, wonen: "kamer" },
    );
    return geldplaatje(k.uitwonend, {
      uitwonend: true,
      ouderInkomen: profiel.ouderInkomen,
      andereKinderen: profiel.andereKinderen,
      ouderBijdrage: profiel.ouderBijdrage,
      bijbaan: profiel.bijbaan,
    });
  }, [profiel]);

  const uur = Number(
    new Intl.DateTimeFormat("nl-NL", { hour: "numeric", timeZone: "Europe/Amsterdam" }).format(new Date()),
  );
  const groet = uur < 6 ? "Goedenacht" : uur < 12 ? "Goedemorgen" : uur < 18 ? "Goedemiddag" : "Goedenavond";

  return (
    <div className="space-y-10 sm:space-y-16">
      {/* ---------- DASHBOARD ---------- */}
      <section data-vast className="space-y-4 pt-1 sm:space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-muted" suppressHydrationWarning>
              {groet}
              {geladen && profiel.naam ? `, ${profiel.naam}` : ""}
            </p>
            <h1 className="mt-0.5 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
              Waar ga jij studeren?
            </h1>
          </div>
          <p className="hidden text-sm text-muted sm:block">{stat.totaal} universitaire bachelors</p>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <KompasKaart />
          <div className="grid content-start gap-4">
            <Aftelklok />
            {/* Snelle acties */}
            <nav aria-label="Snelle acties" className="grid grid-cols-2 gap-3">
              {SNEL.map(({ href, titel, tekst, icoon: Icoon, kleur }) => (
                <Link
                  key={href}
                  href={href}
                  className="kaart tik group flex min-h-[104px] flex-col justify-between p-4"
                >
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${kleur}`}>
                    <Icoon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-semibold leading-tight">{titel}</span>
                    <span className="block text-xs text-muted">{tekst}</span>
                  </span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>

      <div className="lg:hidden">
        <InstallApp />
      </div>

      {/* ---------- MATCHES OF TEST ---------- */}
      {geladen && profiel.vragenlijstKlaar ? (
        <section>
          <Kop
            label="Op basis van je studietest"
            titel="Jouw beste matches"
            actie={{ href: "/zoeken", label: "Alle matches" }}
          />
          <div className="grid gap-4 md:grid-cols-3">
            {matches ? (
              matches.map((r, i) => <OpleidingKaart key={r.opleiding.id} r={r} index={i} />)
            ) : (
              <KaartSkelet aantal={3} />
            )}
          </div>
        </section>
      ) : (
        <section className="relative overflow-hidden rounded-2xl bg-black text-white">
          <Foto
            sleutel="collegezaal"
            className="absolute inset-0 h-full w-full object-cover opacity-70"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-transparent" aria-hidden />
          <div className="relative grid items-center gap-8 p-7 sm:p-12 lg:grid-cols-[1fr_300px]">
            <div>
              <p className="text-sm font-semibold text-white/80">De studietest · 4 minuten</p>
              <h2 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">Twijfel je nog? Begin hier.</h2>
              <p className="mt-4 max-w-md text-white/80">
                Zeven vragen, één tik per vraag. Eerst kies je een grote richting, daarna krijg je vragen die daarbij
                passen. Je ziet meteen welke bachelors bij je passen, en waarom.
              </p>
              <Link
                href="/vragenlijst"
                className="mt-8 inline-flex items-center gap-2 rounded-md bg-brand px-6 py-3.5 font-semibold text-white hover:bg-brand-2"
              >
                Start de test <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            {/* Voorproefje van de story */}
            <div className="relative mx-auto hidden aspect-[9/16] w-[240px] overflow-hidden rounded-[18px] border border-white/20 shadow-2xl sm:block">
              <Foto sleutel="lab" className="absolute inset-0 h-full w-full object-cover" sizes="240px" />
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-black/30" />
              <div className="absolute inset-x-2 top-2 flex gap-1">
                {[1, 1, 0.5, 0, 0, 0, 0].map((w, i) => (
                  <div key={i} className="h-[2px] flex-1 rounded-full bg-white/35">
                    <div className="h-full bg-white" style={{ width: `${w * 100}%` }} />
                  </div>
                ))}
              </div>
              <div className="absolute inset-x-3 top-9 space-y-1.5 text-[11px] text-[#0b0d12]">
                <p className="rounded bg-white/90 px-3 py-2">
                  Wat zou je het liefst <b>een dag</b> doen?
                </p>
                {[
                  "Een app programmeren",
                  "Meelopen met een chirurg",
                  "Een robot ontwerpen",
                  "Proeven doen in een lab",
                ].map((t, i) => (
                  <p key={t} className="flex overflow-hidden rounded bg-white/85">
                    <span className="w-6 shrink-0 bg-brand py-1.5 text-center font-bold text-white">{"ABCD"[i]}</span>
                    <span className="px-2 py-1.5">{t}</span>
                  </p>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ---------- RICHTINGEN ---------- */}
      <section>
        <Kop label="Tien richtingen" titel="Waar wil je meer over weten?" />
        <div className="scroll-x -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5">
          {HOOFDRICHTINGEN.map((s) => (
            <div key={s} className="w-[44vw] max-w-[220px] shrink-0 snap-start sm:w-auto sm:max-w-none">
              <Kantel className="rounded-xl">
                <Link
                  href={`/zoeken?sector=${s}`}
                  className="group relative block aspect-[4/5] overflow-hidden rounded-xl bg-black text-white"
                >
                  <Foto
                    sleutel={SECTOR_FOTO[s]}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    sizes="(min-width: 1024px) 230px, 50vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3 sm:p-3.5">
                    <p className="afbreken text-[15px] font-bold leading-tight tracking-tight sm:text-[17px]">
                      {SECTOR[s].naam}
                    </p>
                    <p className="mt-0.5 text-xs text-white/75">{stat.perSector[s] ?? 0} bachelors</p>
                  </div>
                </Link>
              </Kantel>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- GELD EN KAMER ---------- */}
      <section className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-2">
        <div className="bg-card p-7 sm:p-10">
          <p className="bovenschrift">Geld & DUO</p>
          <h2 className="display mt-2 text-3xl sm:text-4xl">Wat kost een kamer in Utrecht?</h2>
          <p className="mt-2 text-muted">
            Met de bedragen van DUO voor september 2027
            {profiel.ouderInkomen !== null ? " en het inkomen van je ouders" : ""}.
          </p>
          <dl className="mt-8 space-y-3 text-[15px]">
            {[
              ["Uitgaven per maand", euro(voorbeeld.kosten), ""],
              ["Basisbeurs + aanvullende beurs", `− ${euro(voorbeeld.gift)}`, "text-groen"],
              ["Bijbaan en ouders", `− ${euro(voorbeeld.bijbaan + voorbeeld.ouders)}`, ""],
            ].map(([l, w, k]) => (
              <div key={l} className="flex justify-between border-b border-line pb-3">
                <dt className="text-muted">{l}</dt>
                <dd className={`tabular ${k}`}>{w}</dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between pt-1">
              <dt className="font-medium">Zelf lenen</dt>
              <dd className="display text-3xl tabular">{euro(voorbeeld.teLenen)}</dd>
            </div>
          </dl>
          <Link
            href="/geld"
            className="mt-6 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-brand"
          >
            <span className="streep">Reken je eigen situatie uit</span> <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="bg-card p-7 sm:p-10">
          <p className="bovenschrift">Kamer vinden</p>
          <h2 className="display mt-2 text-3xl sm:text-4xl">Inschrijven kan al vanaf je zestiende</h2>
          <ol className="mt-8 space-y-5">
            {KAMER_STAPPEN.slice(0, 3).map((s, i) => (
              <li key={s.titel} className="grid grid-cols-[2rem_1fr] gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand tabular">
                  {i + 1}
                </span>
                <div>
                  <p className="font-medium">{s.titel}</p>
                  <p className="mt-0.5 text-sm text-muted">{s.tekst}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link
            href="/kamer"
            className="mt-6 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-brand"
          >
            <span className="streep">Het hele stappenplan en alle steden</span> <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* ---------- UNIVERSITEITEN ---------- */}
      <section>
        <Kop label="Waar kun je heen?" titel="Universiteiten" actie={{ href: "/kaart", label: "Op de kaart" }} />
        <div className="scroll-x -mx-4 mb-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-4">
          {Object.entries(STAD_FOTO).map(([stad, f]) => (
            <div key={stad} className="w-[70vw] shrink-0 snap-start sm:w-auto">
              <Kantel className="rounded-xl">
                <Link
                  href={`/plaats/${plaatsSlug(stad)}`}
                  className="group relative block aspect-[4/3] overflow-hidden rounded-xl bg-black text-white"
                >
                  <Foto
                    sleutel={f}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    sizes="(min-width: 1024px) 280px, 70vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                  <p className="absolute bottom-3 left-3.5 text-lg font-bold tracking-tight">{plaatsNaam(stad)}</p>
                </Link>
              </Kantel>
            </div>
          ))}
        </div>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-x-8">
          {stat.instellingen.map((u) => (
            <li key={u.naam} className="border-b border-line">
              <Link
                href={`/plaats/${plaatsSlug(u.plaats)}`}
                className="group flex items-baseline justify-between gap-4 py-3.5"
              >
                <span>
                  <span className="block group-hover:underline group-hover:underline-offset-4">{u.naam}</span>
                  <span className="text-sm text-muted">{plaatsNaam(u.plaats)}</span>
                </span>
                <span className="flex items-center gap-1 text-sm text-muted tabular">
                  {u.aantal} <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
