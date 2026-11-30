"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import { MAIL_SOORTEN, type MailSoort } from "@/lib/mail";
import { useStore } from "@/lib/store";

/**
 * Verschijnt één keer, vlak nadat je een account hebt gemaakt: mogen we je mailen?
 * De vakjes staan bewust UIT: volgens de AVG telt alleen een actieve keuze als toestemming.
 */
export function MailToestemming() {
  const { geladen, gebruiker, mail, zetMail } = useStore();
  const [keuze, setKeuze] = useState<MailSoort[]>([]);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState("");
  const open = geladen && !!gebruiker && mail?.toestemming === null;

  useEffect(() => {
    if (!open) return;
    const oud = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = oud;
    };
  }, [open]);

  if (!open) return null;

  const bewaar = async (soorten: MailSoort[]) => {
    setBezig(true);
    const r = await zetMail(soorten);
    setBezig(false);
    if (r.fout) setFout(r.fout);
  };

  return (
    <div
      className="fixed inset-0 z-[3000] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mail-titel"
    >
      <div className="binnenkomen w-full max-w-md rounded-t-2xl bg-card p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
          <Bell className="h-5 w-5" />
        </span>
        <h2 id="mail-titel" className="kop mt-4 text-2xl">
          Welkom! Mogen we je herinneren?
        </h2>
        <p className="mt-1.5 text-[15px] text-muted">
          We sturen je alleen mail waar je zelf voor kiest, naar <span className="text-ink">{gebruiker!.email}</span>.
          Afmelden kan altijd, met één klik onderaan elke mail.
        </p>

        <div className="mt-5 space-y-2.5">
          {MAIL_SOORTEN.map((s) => {
            const aan = keuze.includes(s.id);
            return (
              <label
                key={s.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${aan ? "border-brand bg-brand-soft" : "border-line hover:border-ink/30"}`}
              >
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={aan}
                  onChange={() => setKeuze((k) => (aan ? k.filter((x) => x !== s.id) : [...k, s.id]))}
                />
                <span>
                  <span className="block font-semibold">{s.titel}</span>
                  <span className="text-sm text-muted">{s.tekst}</span>
                </span>
              </label>
            );
          })}
        </div>

        {fout && <p className="mt-3 text-sm text-rood">{fout}</p>}

        <div className="mt-5 grid gap-2">
          <button
            type="button"
            disabled={bezig || keuze.length === 0}
            onClick={() => bewaar(keuze)}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-brand font-semibold text-white hover:bg-brand-2 disabled:opacity-40"
          >
            <Check className="h-4 w-4" /> Ja, stuur me deze herinneringen
          </button>
          <button
            type="button"
            disabled={bezig}
            onClick={() => bewaar([])}
            className="min-h-11 rounded-md text-sm font-medium text-muted hover:text-ink"
          >
            Nee, liever geen mail
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-muted">
          Je kunt dit later aanpassen in je profiel. Lees ook ons{" "}
          <Link href="/privacy" className="underline">
            privacybeleid
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
