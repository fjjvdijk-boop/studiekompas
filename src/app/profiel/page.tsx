"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Check, Cloud, HardDrive, LogOut, Mail } from "lucide-react";
import { MAIL_SOORTEN, type MailSoort } from "@/lib/mail";
import { HOOFDRICHTINGEN, SECTOR } from "@/data/sectoren";
import { euro, reistijdTekst } from "@/lib/bereken";
import { useStore } from "@/lib/store";
import type { Profiel, TaalVoorkeur, Wonen } from "@/lib/types";
import { PaginaKop, Schuif, Segment } from "@/components/ui";
import { DiplomaKiezer } from "@/components/DiplomaKiezer";
import { InstallApp } from "@/components/InstallApp";
import { WoonplaatsKiezer } from "@/components/WoonplaatsKiezer";

export default function ProfielPagina() {
  const { profiel, slaProfielOp, geladen } = useStore();
  const [p, setP] = useState<Profiel>(profiel);
  const [opgeslagen, setOpgeslagen] = useState(false);

  useEffect(() => {
    if (geladen) setP(profiel);
  }, [geladen, profiel]);

  if (!geladen) return <div className="h-96 animate-pulse rounded-2xl bg-card-2" />;

  const zet = <K extends keyof Profiel>(k: K, v: Profiel[K]) => {
    setP((oud) => ({ ...oud, [k]: v }));
    setOpgeslagen(false);
  };
  const opslaan = async () => {
    await slaProfielOp(p);
    setOpgeslagen(true);
  };
  const veranderd = JSON.stringify(p) !== JSON.stringify(profiel);

  return (
    <>
      <PaginaKop
        label="Profiel"
        titel={p.naam ? `Hoi ${p.naam}` : "Mijn profiel"}
        sub="Hiermee berekenen we je match-score, je toelating, je reistijd en je geldplaatje."
      />

      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-14">
          <Blok titel="Over jou">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="bovenschrift mb-2 block">Voornaam</span>
                <input
                  value={p.naam}
                  onChange={(e) => zet("naam", e.target.value)}
                  autoComplete="given-name"
                  placeholder="Je voornaam"
                  className="focus-ring w-full rounded-xl border border-line bg-card px-4 py-3.5 text-[15px]"
                />
              </label>
              <div>
                <span className="bovenschrift mb-2 block">Woonplaats</span>
                <WoonplaatsKiezer waarde={p.woonplaats} kies={(w) => zet("woonplaats", w)} />
              </div>
            </div>
          </Blok>

          <Blok titel="Toelating">
            <DiplomaKiezer
              waarde={p}
              zet={(w) => {
                setP((o) => ({ ...o, ...w }));
                setOpgeslagen(false);
              }}
            />
          </Blok>

          <Blok titel="Voorkeuren">
            <div className="space-y-7">
              <div>
                <span className="bovenschrift mb-2 block">Voertaal</span>
                <Segment
                  waarde={p.taal}
                  kies={(t: TaalVoorkeur) => zet("taal", t)}
                  opties={[
                    { waarde: "beide", label: "Maakt niet uit" },
                    { waarde: "nl", label: "Nederlands" },
                    { waarde: "en", label: "Engels" },
                  ]}
                />
              </div>
              <div>
                <span className="bovenschrift mb-2 block">Wonen</span>
                <Segment
                  waarde={p.wonen}
                  kies={(w: Wonen) => zet("wonen", w)}
                  opties={[
                    { waarde: "thuis", label: "Thuis" },
                    { waarde: "allebei", label: "Weet nog niet" },
                    { waarde: "kamer", label: "Op kamer" },
                  ]}
                />
              </div>
              <div>
                <div className="mb-3 flex items-baseline justify-between">
                  <span className="bovenschrift">Max. reistijd (enkele reis)</span>
                  <span className="display text-xl tabular">{reistijdTekst(p.maxReistijd)}</span>
                </div>
                <Schuif
                  label="Maximale reistijd"
                  waarde={p.maxReistijd}
                  min={15}
                  max={150}
                  stap={5}
                  zet={(n) => zet("maxReistijd", n)}
                />
              </div>
            </div>
          </Blok>

          <Blok titel="Geld" actie={{ href: "/geld", label: "Uitgebreid rekenen" }}>
            <dl className="grid grid-cols-2 border-y border-line sm:grid-cols-4">
              {[
                ["Inkomen ouders", p.ouderInkomen === null ? "onbekend" : euro(p.ouderInkomen)],
                ["Bijdrage ouders", euro(p.ouderBijdrage)],
                ["Bijbaan", euro(p.bijbaan)],
                ["Max. lenen", euro(p.maxLenen)],
              ].map(([l, w], i) => (
                <div
                  key={l}
                  className={`py-4 ${i % 2 ? "pl-4" : "pr-4"} ${i > 0 ? "sm:border-l sm:border-line sm:pl-4" : ""} ${i > 1 ? "border-t border-line sm:border-t-0" : ""}`}
                >
                  <dt className="bovenschrift">{l}</dt>
                  <dd className="display mt-1 text-xl tabular">{w}</dd>
                </div>
              ))}
            </dl>
          </Blok>

          <Blok
            titel="Interesses"
            actie={{ href: "/vragenlijst", label: p.vragenlijstKlaar ? "Test opnieuw" : "Doe de test" }}
          >
            <p className="mb-5 text-sm text-muted">
              {p.vragenlijstKlaar
                ? "Uit je studietest. Je kunt ze hier bijstellen."
                : "Doe de studietest, of stel ze zelf in."}
            </p>
            <ul className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
              {HOOFDRICHTINGEN.map((s) => {
                const w = Math.round((p.interesse[s] ?? 0) * 100);
                return (
                  <li key={s}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span>{SECTOR[s].naam}</span>
                      <span className="text-xs text-muted tabular">{w}</span>
                    </div>
                    <Schuif
                      label={SECTOR[s].naam}
                      waarde={w}
                      min={0}
                      max={100}
                      stap={5}
                      zet={(n) => zet("interesse", { ...p.interesse, [s]: n / 100 })}
                    />
                  </li>
                );
              })}
            </ul>
          </Blok>

          <div className="sticky bottom-20 z-20 flex items-center gap-4 rounded-full border border-line bg-card p-2 pl-5 shadow-groot lg:bottom-6">
            <span className="flex-1 text-sm text-muted">
              {opgeslagen ? (
                <span className="inline-flex items-center gap-1.5 text-groen">
                  <Check className="h-4 w-4" /> Opgeslagen
                </span>
              ) : veranderd ? (
                "Je hebt wijzigingen"
              ) : (
                "Alles is opgeslagen"
              )}
            </span>
            <button
              type="button"
              onClick={opslaan}
              disabled={!veranderd}
              className="rounded-md bg-brand px-6 py-2.5 text-sm text-white disabled:opacity-30"
            >
              Opslaan
            </button>
          </div>
        </div>

        <aside className="space-y-8">
          <Account />
          <div className="kaart p-5">
            <h2 className="mb-3 font-semibold">App</h2>
            <InstallApp variant="vast" />
          </div>
          <div className="border-t border-line pt-5 text-sm text-muted">
            <h2 className="display mb-3 text-xl text-ink">Hoe werkt de match-score?</h2>
            <ul className="space-y-2">
              <li>
                <span className="text-ink">50</span> punten: past de richting bij je studietest? Min 10 als de voertaal
                niet past.
              </li>
              <li>
                <span className="text-ink">10</span> punten: kun je erheen met je profiel en vakken?
              </li>
              <li>
                <span className="text-ink">20</span> punten: hoeveel moet je lenen, tegenover wat je maximaal wilt?
              </li>
              <li>
                <span className="text-ink">20</span> punten: is de reistijd te doen?
              </li>
            </ul>
            <p className="mt-3">Mis je een vak, dan krijgt een opleiding maximaal 70 punten.</p>
          </div>
        </aside>
      </div>
    </>
  );
}

function Blok({
  titel,
  actie,
  children,
}: {
  titel: string;
  actie?: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-5 flex items-end justify-between border-b border-line pb-2">
        <h2 className="display text-2xl">{titel}</h2>
        {actie && (
          <Link
            href={actie.href}
            className="inline-flex min-h-10 items-center text-sm font-semibold text-brand hover:underline"
          >
            {actie.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Account() {
  const { cloud, gebruiker, stuurInloglink, logInMetGoogle, logUit, verwijderAccount, mail, zetMail } = useStore();
  const [invoer, setInvoer] = useState("");
  const [status, setStatus] = useState<string>("");
  const [mailStatus, setMailStatus] = useState("");

  if (!cloud)
    return (
      <div className="kaart p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <HardDrive className="h-4 w-4 text-ink" /> Opgeslagen op dit apparaat
        </h2>
        <p className="mt-1 text-sm text-muted">
          Je profiel en favorieten staan alleen in deze browser. Inloggen en e-mailherinneringen werken zodra de
          beheerder Supabase heeft ingesteld (zie de README).
        </p>
      </div>
    );

  if (gebruiker) {
    const soorten = mail?.soorten ?? [];
    const wissel = async (s: MailSoort) => {
      const nieuw = soorten.includes(s) ? soorten.filter((x) => x !== s) : [...soorten, s];
      setMailStatus("");
      const r = await zetMail(nieuw);
      setMailStatus(r.fout ?? "Opgeslagen");
    };
    return (
      <div className="kaart divide-y divide-line">
        <div className="p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <Cloud className="h-4 w-4 text-ink" /> Ingelogd {gebruiker.via === "google" ? "met Google" : ""}
          </h2>
          <p className="mt-1 break-all text-sm text-muted">{gebruiker.email}</p>
          <p className="mt-2 text-sm text-muted">Je profiel en lijst staan nu op al je apparaten.</p>
        </div>
        <div className="p-5">
          <h3 className="flex items-center gap-2 font-semibold">
            <Bell className="h-4 w-4 text-ink" /> E-mails
          </h3>
          <div className="mt-3 space-y-2">
            {MAIL_SOORTEN.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-start gap-3 rounded-lg p-1.5 hover:bg-card-2">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={soorten.includes(s.id)}
                  onChange={() => void wissel(s.id)}
                />
                <span className="text-sm">
                  <span className="block font-medium">{s.titel}</span>
                  <span className="text-muted">{s.tekst}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted" role="status">
            {mailStatus || (mail?.toestemming ? "Je krijgt de aangevinkte mails." : "Je krijgt geen mail van ons.")}
          </p>
        </div>
        <div className="p-5">
          <button
            type="button"
            onClick={() => void logUit()}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-line px-4 text-sm font-semibold hover:border-rood hover:text-rood"
          >
            <LogOut className="h-4 w-4" /> Uitloggen
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!window.confirm("Weet je het zeker? Je account, profiel en lijst worden definitief verwijderd."))
                return;
              const r = await verwijderAccount();
              if (r.fout) setMailStatus(r.fout);
            }}
            className="mt-2 block min-h-10 text-sm text-muted underline hover:text-rood"
          >
            Account verwijderen
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="kaart p-5">
      <h2 className="font-semibold">Maak een account</h2>
      <p className="mt-1 text-sm text-muted">
        Bewaar je lijst op al je apparaten en krijg, als je wilt, een herinnering voor je open dagen en deadlines. Wat
        je al hebt, neem je mee.
      </p>
      <button
        type="button"
        onClick={async () => {
          const r = await logInMetGoogle();
          if (r.fout) setStatus(r.fout);
        }}
        className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-md border border-line bg-card font-semibold hover:border-ink/40"
      >
        <GoogleLogo /> Doorgaan met Google
      </button>
      <div className="my-4 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" /> of met je e-mail <span className="h-px flex-1 bg-line" />
      </div>
      {status === "verstuurd" ? (
        <p className="rounded-xl bg-groen-soft p-3 text-sm text-groen" role="status">
          Check je mail en klik op de link om in te loggen.
        </p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setStatus("bezig");
            const { fout } = await stuurInloglink(invoer.trim());
            setStatus(fout ?? "verstuurd");
          }}
        >
          <label className="sr-only" htmlFor="inlog-email">
            E-mailadres
          </label>
          <input
            id="inlog-email"
            type="email"
            required
            value={invoer}
            onChange={(e) => setInvoer(e.target.value)}
            placeholder="jij@voorbeeld.nl"
            autoComplete="email"
            className="focus-ring w-full rounded-lg border border-line bg-card px-4 py-3 text-[15px]"
          />
          <button
            type="submit"
            disabled={status === "bezig"}
            className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-brand font-semibold text-white disabled:opacity-60"
          >
            <Mail className="h-4 w-4" /> {status === "bezig" ? "Versturen…" : "Stuur inloglink"}
          </button>
          {status && status !== "bezig" && <p className="mt-2 text-sm text-rood">{status}</p>}
        </form>
      )}
      <p className="mt-3 text-xs text-muted">
        Door in te loggen ga je akkoord met ons{" "}
        <Link href="/privacy" className="underline">
          privacybeleid
        </Link>
        . We mailen je alleen als je daar daarna zelf voor kiest.
      </p>
    </div>
  );
}

/** Het officiële "G"-logo, zoals Google voorschrijft voor inlogknoppen */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}
