"use client";

import Link from "next/link";
import { euro, plaatsNaam } from "@/lib/bereken";
import type { Resultaat } from "@/lib/resultaten";
import { FavorietKnop, ScoreRing, SectorLabel, StoplichtBadge, TaalChip } from "./ui";

export function OpleidingKaart({
  r,
  toonScore = true,
  index = 0,
  extra = 0,
}: {
  r: Resultaat;
  toonScore?: boolean;
  index?: number;
  /** Aantal andere universiteiten met dezelfde opleiding */
  extra?: number;
}) {
  const { opleiding: o, kosten: k, geld, match, licht, reistijd, reistijdSchatting } = r;
  return (
    <Link
      href={`/opleiding/${o.id}`}
      className="kaart focus-ring group binnenkomen flex flex-col overflow-hidden"
      style={{ animationDelay: `${Math.min(index, 12) * 25}ms` }}
    >
      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <SectorLabel sector={o.sector} />
              <TaalChip taal={o.taal} />
            </div>
            <h3 className="text-[17px] font-bold leading-snug tracking-tight sm:text-lg">{o.naam}</h3>
            <p className="mt-0.5 text-sm text-muted">
              {o.instelling.naam} · {plaatsNaam(o.plaats.naam)}
              {extra > 0 && <span> · ook bij {extra} andere</span>}
            </p>
          </div>
          {toonScore && <ScoreRing score={match.score} maat={44} />}
        </div>
        {match.toelating.status === "deficientie" && (
          <p className="w-fit rounded-md bg-oranje-soft px-2 py-1 text-xs font-medium text-oranje">
            Je mist {match.toelating.mist.join(" en ")}
          </p>
        )}
        {match.toelating.status === "nee" && (
          <p className="w-fit rounded-md bg-rood-soft px-2 py-1 text-xs font-medium text-rood">
            Je profiel geeft geen toegang (alleen via een toets)
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line bg-card-2/60 px-4 py-3 sm:px-5">
        <div>
          <p className="text-[11px] font-medium text-muted">{k.thuisMogelijk ? "Thuis wonend" : "Op kamer"}</p>
          <p className="text-base font-bold tabular">
            {k.vanaf && <span className="text-xs font-medium text-muted">vanaf </span>}
            {euro(k.advies)}
            <span className="text-xs font-normal text-muted"> /mnd</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-muted">Zelf lenen</p>
          <p className={`text-base font-bold tabular ${geld.teLenen > 0 ? "" : "text-groen"}`}>
            {k.vanaf && <span className="text-xs font-medium text-muted">vanaf </span>}
            {geld.teLenen > 0 ? euro(geld.teLenen) : "€ 0"}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <StoplichtBadge licht={licht} minuten={reistijd} schatting={reistijdSchatting} />
          <FavorietKnop opleidingId={o.id} />
        </div>
      </div>
    </Link>
  );
}

export function KaartSkelet({ aantal = 6 }: { aantal?: number }) {
  return (
    <>
      {Array.from({ length: aantal }, (_, i) => (
        <div key={i} className="h-[200px] animate-pulse rounded-2xl bg-card-2" />
      ))}
    </>
  );
}
