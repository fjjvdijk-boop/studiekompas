"use client";

import Link from "next/link";
import { useMemo } from "react";
import { CalendarPlus, ChevronRight } from "lucide-react";
import { DEADLINES } from "@/data/deadlines";
import { dagenTot, datumTekst, vandaag } from "@/lib/bereken";
import { useData } from "@/lib/data-client";
import { downloadIcs, maakIcsAfspraken } from "@/lib/ics";
import { useStore } from "@/lib/store";

interface Moment {
  datum: string;
  titel: string;
  href: string;
  jouw?: boolean;
}

/** Hoeveel dagen nog tot je volgende deadline of open dag? Met één tik in je agenda. */
export function Aftelklok() {
  const data = useData();
  const { favorieten } = useStore();
  const nu = vandaag();

  const momenten = useMemo<Moment[]>(() => {
    const lijst: Moment[] = DEADLINES.map((d) => ({
      datum: d.datum,
      titel: d.titel,
      href: d.link.url.startsWith("/") ? d.link.url : "/geld",
    }));
    for (const f of favorieten) {
      if (!f.openDag) continue;
      const o = data?.perId.get(f.opleidingId);
      if (o) lijst.push({ datum: f.openDag, titel: `Open dag ${o.naam}`, href: `/opleiding/${o.id}`, jouw: true });
    }
    return lijst.filter((m) => m.datum >= nu).sort((a, b) => a.datum.localeCompare(b.datum));
  }, [data, favorieten, nu]);

  const [eerste, ...rest] = momenten;
  if (!eerste) return null;
  const dagen = dagenTot(eerste.datum);

  return (
    <section className="kaart overflow-hidden">
      <div className="flex items-center gap-4 p-5">
        <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand text-white shadow-[0_12px_30px_-12px_#2541ff]">
          <span className="text-3xl font-bold leading-none tabular">{dagen}</span>
          <span className="mt-1 text-[11px] font-medium opacity-85">{dagen === 1 ? "dag" : "dagen"}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-muted">
            {eerste.jouw ? "Jouw volgende open dag" : "Volgende deadline"}
          </p>
          <p className="mt-0.5 font-bold leading-snug">{eerste.titel}</p>
          <p className="text-sm text-muted first-letter:uppercase">
            {datumTekst(eerste.datum, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <button
          type="button"
          aria-label="Zet in je agenda"
          onClick={() =>
            downloadIcs(
              "studiekompas-deadline.ics",
              maakIcsAfspraken([
                { uid: eerste.titel.slice(0, 24), datum: eerste.datum, titel: eerste.titel, herinnering: eerste.titel },
              ]),
            )
          }
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"
        >
          <CalendarPlus className="h-5 w-5" />
        </button>
      </div>
      {rest.length > 0 && (
        <ul className="divide-y divide-line border-t border-line">
          {rest.slice(0, 2).map((m) => (
            <li key={m.titel + m.datum}>
              <Link href={m.href} className="flex min-h-12 items-center gap-3 px-5 py-2.5 text-sm hover:bg-card-2">
                <span className="w-14 shrink-0 font-semibold text-brand tabular">{dagenTot(m.datum)} d</span>
                <span className="min-w-0 flex-1 truncate">{m.titel}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
