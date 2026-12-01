"use client";

import { useEffect, useState } from "react";
import { Download, PlusSquare, Share, Smartphone, X } from "lucide-react";
import { useInstalleren } from "@/lib/app";

const WEG = "studiekompas:installeren-weg";

/**
 * "Zet StudieKompas op je beginscherm". Android/Chrome: echte installatieknop. iPhone: uitleg in drie stappen.
 * variant "kaart" kun je wegklikken (home), variant "vast" blijft staan (profiel).
 */
export function InstallApp({ variant = "kaart" }: { variant?: "kaart" | "vast" }) {
  const { isApp, kanInstalleren, ios, installeer } = useInstalleren();
  const [weg, setWeg] = useState(true);
  const [uitleg, setUitleg] = useState(false);

  useEffect(() => {
    try {
      setWeg(variant === "kaart" && localStorage.getItem(WEG) === "1");
    } catch {
      setWeg(false);
    }
  }, [variant]);

  if (isApp) {
    return variant === "vast" ? (
      <p className="flex items-center gap-2 text-sm text-groen">
        <Smartphone className="h-4 w-4" /> Je gebruikt StudieKompas als app. Top!
      </p>
    ) : null;
  }
  if (weg || (!kanInstalleren && !ios)) {
    return variant === "vast" ? (
      <p className="text-sm text-muted">
        Open StudieKompas op je telefoon in Chrome (Android) of Safari (iPhone) om hem als app op je beginscherm te
        zetten.
      </p>
    ) : null;
  }

  const start = async () => {
    if (kanInstalleren) await installeer();
    else setUitleg(true);
  };
  const wegklikken = () => {
    setWeg(true);
    try {
      localStorage.setItem(WEG, "1");
    } catch {}
  };

  return (
    <>
      <div
        className={`grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-3 rounded-2xl ${variant === "kaart" ? "border border-line bg-card p-4 shadow-zacht" : ""}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="h-12 w-12 rounded-xl" />
        <div className="min-w-0">
          <p className="font-semibold leading-tight">StudieKompas als app</p>
          <p className="text-sm text-muted">Op je beginscherm, schermvullend en ook offline.</p>
        </div>
        {variant === "kaart" ? (
          <button
            type="button"
            onClick={wegklikken}
            aria-label="Niet nu"
            className="-mr-1 flex h-9 w-9 items-center justify-center self-start rounded-full text-muted hover:bg-card-2"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={() => void start()}
          className="col-span-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-brand font-semibold text-white"
        >
          <Download className="h-4 w-4" /> Installeer de app
        </button>
      </div>

      {uitleg && (
        <div
          className="fixed inset-0 z-[3000] flex items-end justify-center bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-titel"
          onClick={() => setUitleg(false)}
        >
          <div
            className="binnenkomen w-full max-w-md rounded-t-3xl bg-card p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" aria-hidden />
            <h2 id="ios-titel" className="kop text-2xl">
              Zet StudieKompas op je beginscherm
            </h2>
            <ol className="mt-5 space-y-4">
              {[
                [Share, "Tik onderin Safari op de Deel-knop", "Het vierkantje met een pijltje omhoog."],
                [
                  PlusSquare,
                  "Kies “Zet op beginscherm”",
                  "Scroll een stukje naar beneden als je hem niet meteen ziet.",
                ],
                [Smartphone, "Tik op “Voeg toe”", "StudieKompas staat nu tussen je apps."],
              ].map(([Icoon, titel, tekst], i) => {
                const I = Icoon as typeof Share;
                return (
                  <li key={i} className="flex gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <I className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block font-semibold">
                        {i + 1}. {titel as string}
                      </span>
                      <span className="text-sm text-muted">{tekst as string}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
            <button
              type="button"
              onClick={() => setUitleg(false)}
              className="mt-6 min-h-12 w-full rounded-md bg-brand font-semibold text-white"
            >
              Begrepen
            </button>
          </div>
        </div>
      )}
    </>
  );
}
