import Link from "next/link";
import { Logo } from "./Logo";

const KOLOMMEN: { titel: string; links: { label: string; href: string; extern?: boolean }[] }[] = [
  {
    titel: "Ontdekken",
    links: [
      { label: "Studietest", href: "/vragenlijst" },
      { label: "Alle bachelors", href: "/zoeken" },
      { label: "Studiesteden", href: "/kaart" },
      { label: "Vergelijken", href: "/vergelijken" },
    ],
  },
  {
    titel: "Regelen",
    links: [
      { label: "Geld & DUO", href: "/geld" },
      { label: "Kamer vinden", href: "/kamer" },
      { label: "Open dagen", href: "/open-dagen" },
      { label: "Mijn profiel", href: "/profiel" },
    ],
  },
  {
    titel: "Over StudieKompas",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Broncode", href: "https://github.com/fjjvdijk-boop/studiekompas", extern: true },
      { label: "DUO", href: "https://duo.nl", extern: true },
      { label: "Studielink", href: "https://www.studielink.nl", extern: true },
    ],
  },
];

export function Voettekst() {
  return (
    <footer className="voettekst mb-20 mt-8 border-t border-line bg-card-2/50 lg:mb-0">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.3fr_2fr]">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5">
            <Logo className="h-7 w-7 text-ink" />
            <span className="text-lg font-bold tracking-tight">StudieKompas</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Kies je universitaire studie: een studietest, alle bachelors met wat ze je per maand kosten, wat DUO betaalt
            en hoe je aan een kamer komt.
          </p>
        </div>
        <nav className="grid grid-cols-2 gap-8 sm:grid-cols-3" aria-label="Voettekst">
          {KOLOMMEN.map((k) => (
            <div key={k.titel}>
              <h2 className="text-sm font-semibold">{k.titel}</h2>
              <ul className="mt-3 space-y-0.5">
                {k.links.map((l) => (
                  <li key={l.label}>
                    {l.extern ? (
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center text-sm text-muted hover:text-ink"
                      >
                        {l.label}
                      </a>
                    ) : (
                      <Link
                        href={l.href}
                        className="inline-flex min-h-9 items-center text-sm text-muted hover:text-ink"
                      >
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs leading-relaxed text-muted sm:px-6">
          Gemaakt als eindopdracht Informatica (6 vwo). Opleidingen: DUO Open Onderwijsdata · Toelatingseisen: Regeling
          aanmelding en toelating hoger onderwijs · Bedragen: duo.nl · Kamerhuur: Kamernet Huurmonitor · Foto&apos;s:
          Wikimedia Commons. Alles zonder garantie: check altijd de officiële bron.
        </p>
      </div>
    </footer>
  );
}
