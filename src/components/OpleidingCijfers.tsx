"use client";

import { useMemo } from "react";
import { CalendarPlus, TrendingDown, TrendingUp } from "lucide-react";
import { DEADLINES } from "@/data/deadlines";
import { datumTekst, getal, plaatsNaam, vandaag } from "@/lib/bereken";
import { useData } from "@/lib/data-client";
import { downloadIcs, maakIcsAfspraken, type Afspraak } from "@/lib/ics";
import type { Opleiding } from "@/lib/types";

/** Hoe groot is de opleiding, groeit ze, en hoe verhoudt ze zich tot dezelfde opleiding elders? (DUO) */
export function OpleidingCijfers({ o }: { o: Opleiding }) {
  const data = useData();
  const reeks = o.instroomReeks;
  const max = reeks ? Math.max(...reeks.aantallen, 1) : 1;
  const eerste = reeks?.aantallen.find((x) => x > 0) ?? 0;
  const laatste = reeks?.aantallen.at(-1) ?? 0;
  const trend = eerste > 0 && laatste > 0 ? Math.round(((laatste - eerste) / eerste) * 100) : null;

  // Dezelfde opleiding aan andere universiteiten: op welke plek staat deze qua grootte?
  const vergelijking = useMemo(() => {
    if (!data || o.studenten === null) return null;
    const zelfde = data.opleidingen.filter((x) => x.naam === o.naam && x.studenten !== null);
    if (zelfde.length < 2) return null;
    const gesorteerd = [...zelfde].sort((a, b) => b.studenten! - a.studenten!);
    return { plek: gesorteerd.findIndex((x) => x.id === o.id) + 1, aantal: zelfde.length };
  }, [data, o]);

  if (o.studenten === null && !reeks) return null;

  return (
    <div>
      <h3 className="kop text-xl">Hoe groot is de opleiding?</h3>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-card-2 p-4">
          <dt className="text-sm text-muted">Studenten</dt>
          <dd className="display mt-0.5 text-3xl tabular">{o.studenten !== null ? getal(o.studenten) : "–"}</dd>
          {vergelijking && (
            <dd className="mt-1 text-xs text-muted">
              {vergelijking.plek === 1 ? "De grootste" : `Nummer ${vergelijking.plek}`} van {vergelijking.aantal}{" "}
              universiteiten met {o.naam}
            </dd>
          )}
        </div>
        <div className="rounded-xl bg-card-2 p-4">
          <dt className="text-sm text-muted">Nieuwe instroom</dt>
          <dd className="display mt-0.5 text-3xl tabular">{laatste ? getal(laatste) : "–"}</dd>
          {trend !== null && (
            <dd
              className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${trend >= 0 ? "text-groen" : "text-oranje"}`}
            >
              {trend >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {trend > 0 ? "+" : ""}
              {trend}% in {reeks!.aantallen.length - 1} jaar
            </dd>
          )}
        </div>
      </dl>
      {reeks && (
        <figure className="mt-4">
          <div className="flex h-28 items-end gap-2" role="img" aria-label="Nieuwe instroom per studiejaar">
            {reeks.aantallen.map((n, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[11px] text-muted tabular">{n || ""}</span>
                <div
                  className={`w-full rounded-t-md ${i === reeks.aantallen.length - 1 ? "bg-brand" : "bg-brand/35"}`}
                  style={{ height: `${Math.max(4, (n / max) * 80)}px` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-2 text-[11px] text-muted tabular">
            {reeks.aantallen.map((_, i) => (
              <span key={i} className="flex-1 text-center">
                {String(reeks.van + i).slice(2)}/{String(reeks.van + i + 1).slice(2)}
              </span>
            ))}
          </div>
          <figcaption className="mt-2 text-xs text-muted">
            Nieuwe instroom = studenten die voor het eerst in het hoger onderwijs beginnen, in{" "}
            {plaatsNaam(o.plaats.naam)}. Overstappers van een andere opleiding tellen niet mee. Bron: DUO.
          </figcaption>
        </figure>
      )}
    </div>
  );
}

/** Wat moet je wanneer doen voor deze opleiding? Met export naar je agenda. */
export function Tijdlijn({ o, openDag }: { o: Opleiding; openDag: string | null }) {
  const nu = vandaag();
  const start = o.instelling.privaat ? null : "2027-09-01";
  const stappen = useMemo(() => {
    const lijst: { datum: string; titel: string; tekst: string; jouw?: boolean }[] = [
      ...DEADLINES.map((d) => ({ datum: d.datum, titel: d.titel, tekst: d.tekst })),
    ];
    if (openDag)
      lijst.push({
        datum: openDag,
        titel: `Jouw open dag: ${o.naam}`,
        tekst: `${o.instelling.naam}, ${plaatsNaam(o.plaats.naam)}. Meld je vooraf aan op de site van de universiteit.`,
        jouw: true,
      });
    if (start)
      lijst.push({
        datum: start,
        titel: "Start van het studiejaar",
        tekst: "De meeste bachelors beginnen begin september, vaak met een introductieweek ervoor.",
      });
    return lijst.sort((a, b) => a.datum.localeCompare(b.datum));
  }, [o, openDag, start]);

  const naarAgenda = () => {
    const afspraken: Afspraak[] = stappen
      .filter((s) => s.datum >= nu)
      .map((s) => ({
        uid: `${o.id}-${s.titel.slice(0, 20)}`,
        datum: s.datum,
        titel: s.jouw ? s.titel : `${s.titel} (${o.naam})`,
        herinnering: s.titel,
        url: s.jouw ? (o.url ?? o.instelling.url) : null,
      }));
    downloadIcs(`studiekompas-${o.naam}.ics`, maakIcsAfspraken(afspraken));
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="kop text-xl">Jouw tijdlijn tot de start</h3>
        <button
          type="button"
          onClick={naarAgenda}
          className="inline-flex min-h-10 items-center gap-2 rounded-md border border-line px-3 text-sm font-semibold hover:border-brand hover:text-brand"
        >
          <CalendarPlus className="h-4 w-4" /> Alles in je agenda
        </button>
      </div>
      <ol className="relative mt-5 space-y-5 border-l-2 border-line pl-5">
        {stappen.map((s) => {
          const voorbij = s.datum < nu;
          return (
            <li key={s.titel + s.datum} className={`relative ${voorbij ? "opacity-45" : ""}`}>
              <span
                className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-card ${s.jouw ? "bg-accent" : voorbij ? "bg-line" : "bg-brand"}`}
              />
              <p className="text-xs font-semibold text-brand first-letter:uppercase">
                {datumTekst(s.datum, { day: "numeric", month: "long", year: "numeric" })}
                {voorbij && " · voorbij"}
              </p>
              <p className="font-semibold">{s.titel}</p>
              <p className="mt-0.5 text-sm text-muted">{s.tekst}</p>
            </li>
          );
        })}
      </ol>
      {!openDag && (
        <p className="mt-4 text-sm text-muted">
          Bewaar deze opleiding en plan je open dag (verderop op deze pagina), dan staat die er ook tussen.
        </p>
      )}
    </div>
  );
}
