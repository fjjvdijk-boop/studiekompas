"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BedDouble, Compass, Heart, Home, Search, UserRound, Wallet } from "lucide-react";
import { tril } from "@/lib/app";
import { Logo } from "./Logo";
import { useStore } from "@/lib/store";
import { ThemaKnop } from "./ThemaKnop";

const DESKTOP = [
  { href: "/vragenlijst", label: "Studietest" },
  { href: "/zoeken", label: "Opleidingen" },
  { href: "/kaart", label: "Steden" },
  { href: "/geld", label: "Geld & DUO" },
  { href: "/kamer", label: "Kamer vinden" },
];

const MOBIEL = [
  { href: "/", label: "Home", icoon: Home },
  { href: "/zoeken", label: "Opleidingen", icoon: Search },
  { href: "/vragenlijst", label: "Test", icoon: Compass },
  { href: "/geld", label: "Geld", icoon: Wallet },
  { href: "/kamer", label: "Kamer", icoon: BedDouble },
];

function actief(pad: string, href: string) {
  if (href === "/") return pad === "/";
  if (href === "/zoeken") return pad.startsWith("/zoeken") || pad.startsWith("/opleiding");
  if (href === "/kaart") return pad.startsWith("/kaart") || pad.startsWith("/plaats");
  return pad.startsWith(href);
}

export function Navigatie() {
  const pad = usePathname();
  const { favorieten, profiel, heeftProfiel, geladen } = useStore();
  const aantal = favorieten.length;
  const initiaal = profiel.naam.trim().charAt(0).toUpperCase();
  // Zodra je scrolt krijgt de menubalk een schaduwtje, zoals in een app
  const [gescrold, setGescrold] = useState(false);
  useEffect(() => {
    const kijk = () => setGescrold(window.scrollY > 4);
    kijk();
    window.addEventListener("scroll", kijk, { passive: true });
    return () => window.removeEventListener("scroll", kijk);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-[1000] border-b bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-md backdrop-saturate-150 transition-[box-shadow,border-color] duration-200 ${
          gescrold ? "border-line shadow-[0_4px_20px_-12px_rgba(11,13,18,0.25)]" : "border-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-4 sm:px-6">
          <Link href="/" className="focus-ring flex items-center gap-2.5 rounded">
            <Logo className="h-7 w-7 text-ink" />
            <span className="display text-[21px] leading-none">StudieKompas</span>
          </Link>
          <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label="Hoofdmenu">
            {DESKTOP.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={actief(pad, href) ? "page" : undefined}
                className={`focus-ring rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  actief(pad, href) ? "bg-brand-soft text-brand" : "text-muted hover:bg-card-2 hover:text-ink"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemaKnop />
            <Link
              href="/vergelijken"
              aria-label={`Mijn lijst (${aantal})`}
              className={`focus-ring relative flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                pad.startsWith("/vergelijken") || pad.startsWith("/open-dagen")
                  ? "border-ink"
                  : "border-line hover:border-ink"
              }`}
            >
              <Heart className="h-[17px] w-[17px]" strokeWidth={1.75} />
              {aantal > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] text-brand-ink">
                  {aantal}
                </span>
              )}
            </Link>
            <Link
              href="/profiel"
              aria-label="Mijn profiel"
              className={`focus-ring flex h-10 items-center gap-2 rounded-full border pl-1 pr-1 transition-colors sm:pr-3.5 ${
                pad === "/profiel" ? "border-ink" : "border-line hover:border-ink"
              }`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">
                {geladen && heeftProfiel && initiaal ? initiaal : <UserRound className="h-4 w-4" />}
              </span>
              <span className="hidden text-sm sm:inline">{geladen && profiel.naam ? profiel.naam : "Profiel"}</span>
            </Link>
          </div>
        </div>
      </header>

      <nav
        aria-label="Hoofdmenu"
        className="fixed inset-x-0 bottom-0 z-[1000] border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {MOBIEL.map(({ href, label, icoon: Icoon }) => {
            const is = actief(pad, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={is ? "page" : undefined}
                  onClick={() => {
                    tril();
                    // Tik je op het tabblad waar je al bent? Dan terug naar boven, zoals in andere apps
                    if (is) window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`flex flex-col items-center gap-0.5 pb-1.5 pt-2 text-[11px] ${is ? "font-semibold text-brand" : "text-muted"}`}
                >
                  <span
                    key={is ? pad : "uit"}
                    className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${is ? "wip bg-brand-soft" : ""}`}
                  >
                    <Icoon className="h-5 w-5" strokeWidth={is ? 2.2 : 1.7} />
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
