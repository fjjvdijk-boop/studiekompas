"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw, Share2, X } from "lucide-react";
import { HOOFDRICHTINGEN, SECTOR } from "@/data/sectoren";
import { DOMEINEN, LEGE_ANTWOORDEN, VRAGEN, berekenUitslag, type Antwoorden } from "@/data/vragenlijst";
import { SECTOR_FOTO, type FotoSleutel } from "@/data/fotos";
import { bereken } from "@/lib/bereken";
import { useData } from "@/lib/data-client";
import { useStore } from "@/lib/store";
import { tril } from "@/lib/app";
import type { Profiel, SectorId, TaalVoorkeur, Wonen } from "@/lib/types";
import { DiplomaKiezer, diplomaCompleet } from "@/components/DiplomaKiezer";
import { Foto, FotoBron } from "@/components/Foto";
import { KaartSkelet, OpleidingKaart } from "@/components/OpleidingKaart";
import { WoonplaatsKiezer } from "@/components/WoonplaatsKiezer";
import type { KompasBesturing } from "@/components/three/Kompas3D";

// Het 3D-kompas dat "zoekt" terwijl we je matches berekenen
const Kompas3D = dynamic(() => import("@/components/three/Kompas3D"), { ssr: false });

function ZoekKompas() {
  const besturing = useRef<KompasBesturing>({ voortgang: 0, naaldDoel: null, rustig: false, zoeken: true });
  return <Kompas3D besturing={besturing} stofjes />;
}

const KompasRadar = dynamic(() => import("@/components/KompasRadar"), {
  ssr: false,
  loading: () => <div className="h-[320px] animate-pulse rounded-2xl bg-card-2" />,
});

type Stap =
  | "intro"
  | "domein"
  | `vraag:${number}`
  | "tussen"
  | "jij"
  | "diploma"
  | "wonen"
  | "taal"
  | "inkomen"
  | "lenen"
  | "rekenen"
  | "resultaat";

const STORY: Stap[] = [
  "intro",
  "domein",
  ...[0, 1, 2, 3, 4, 5].map((i) => `vraag:${i}` as const),
  "tussen",
  "jij",
  "diploma",
  "wonen",
  "taal",
  "inkomen",
  "lenen",
  "rekenen",
];
const TUSSENSTAND = "studiekompas:test-v4";
const ANTWOORDEN_SLEUTEL = "studiekompas:antwoorden-v4";
const LETTERS = ["A", "B", "C", "D", "E"];

const INKOMENS: { label: string; waarde: number | null }[] = [
  { label: "Minder dan € 45.000", waarde: 40000 },
  { label: "€ 45.000 tot € 70.000", waarde: 57500 },
  { label: "€ 70.000 tot € 100.000", waarde: 85000 },
  { label: "Meer dan € 100.000", waarde: 120000 },
  { label: "Weet ik niet", waarde: null },
];
const LENEN: { label: string; waarde: number }[] = [
  { label: "Liever helemaal niet", waarde: 0 },
  { label: "Een beetje, tot zo'n € 200 per maand", waarde: 200 },
  { label: "Als het moet, tot zo'n € 550 per maand", waarde: 550 },
];
const WONEN: [Wonen, string][] = [
  ["kamer", "Op kamer, in de stad van mijn studie"],
  ["thuis", "Thuis blijven en reizen"],
  ["allebei", "Weet ik nog niet"],
];
const TALEN: [TaalVoorkeur, string][] = [
  ["nl", "Liefst in het Nederlands"],
  ["en", "Juist in het Engels"],
  ["beide", "Maakt me niet uit"],
];

function lees<T>(sleutel: string, opslag: Storage): T | null {
  try {
    return JSON.parse(opslag.getItem(sleutel) ?? "null") as T | null;
  } catch {
    return null;
  }
}

export default function Vragenlijst() {
  const { profiel, geladen, slaProfielOp } = useStore();
  const [stap, setStap] = useState<Stap>("intro");
  const [concept, setConcept] = useState<Profiel>(profiel);
  const [a, setA] = useState<Antwoorden>(LEGE_ANTWOORDEN);
  const [hersteld, setHersteld] = useState(false);

  useEffect(() => {
    if (!geladen || hersteld) return;
    setHersteld(true);
    setConcept(profiel);
    const vorige = lees<Antwoorden>(ANTWOORDEN_SLEUTEL, localStorage);
    if (vorige?.domein) setA(vorige);
    const t = lees<{ stap: Stap; concept: Profiel; a: Antwoorden }>(TUSSENSTAND, sessionStorage);
    if (t && STORY.includes(t.stap) && t.stap !== "rekenen") {
      setConcept(t.concept);
      setA(t.a);
      setStap(t.stap);
    }
  }, [geladen, hersteld, profiel]);

  useEffect(() => {
    if (!hersteld || stap === "intro" || stap === "resultaat") return;
    try {
      sessionStorage.setItem(TUSSENSTAND, JSON.stringify({ stap, concept, a }));
    } catch {}
  }, [hersteld, stap, concept, a]);

  const uitslag = useMemo(() => berekenUitslag(a), [a]);

  const afronden = useCallback(async () => {
    const p: Profiel = { ...concept, interesse: uitslag.interesse, vragenlijstKlaar: true };
    setConcept(p);
    await slaProfielOp(p);
    try {
      localStorage.setItem(ANTWOORDEN_SLEUTEL, JSON.stringify(a));
      sessionStorage.removeItem(TUSSENSTAND);
    } catch {}
    setStap("resultaat");
    window.scrollTo({ top: 0 });
  }, [a, concept, slaProfielOp, uitslag.interesse]);

  if (stap === "resultaat")
    return (
      <Resultaat
        profiel={concept}
        redenen={uitslag.redenen}
        opnieuw={() => {
          setA(LEGE_ANTWOORDEN);
          setStap("domein");
        }}
      />
    );

  return (
    <Story
      stap={stap}
      setStap={setStap}
      a={a}
      setA={setA}
      concept={concept}
      setConcept={setConcept}
      afronden={afronden}
      eerderGedaan={profiel.vragenlijstKlaar}
    />
  );
}

/* ------------------------------------------------------------------ */
/* De story: schermvullende foto, grote vraag, glazen antwoorden       */
/* ------------------------------------------------------------------ */

interface StoryProps {
  stap: Stap;
  setStap: (s: Stap) => void;
  a: Antwoorden;
  setA: React.Dispatch<React.SetStateAction<Antwoorden>>;
  concept: Profiel;
  setConcept: React.Dispatch<React.SetStateAction<Profiel>>;
  afronden: () => void;
  eerderGedaan: boolean;
}

/** Hoofdrichting die nu bovenaan staat, of null als er nog niets is beantwoord */
function leider(a: Antwoorden): { s: SectorId; w: number }[] {
  if (!a.domein || !a.keuzes.some((k) => k !== null)) return [];
  const { interesse } = berekenUitslag(a);
  return HOOFDRICHTINGEN.map((s) => ({ s, w: interesse[s] ?? 0 })).sort((x, y) => y.w - x.w);
}

/** Welke foto hoort bij een stap? Los van de rest, zodat we de volgende foto alvast kunnen laden. */
function fotoVoor(stap: Stap, a: Antwoorden): FotoSleutel {
  if (stap.startsWith("vraag:")) return (a.domein ? VRAGEN[a.domein] : VRAGEN.twijfel)[Number(stap.slice(6))].foto;
  switch (stap) {
    case "intro":
      return "stad-amsterdam";
    case "domein":
      return "samenwerken";
    case "tussen": {
      const top = leider(a)[0];
      return top ? SECTOR_FOTO[top.s] : "campus";
    }
    case "jij":
      return "stad-utrecht";
    case "diploma":
      return "collegezaal";
    case "wonen":
      return "kamer";
    case "taal":
      return "stad-maastricht";
    case "inkomen":
      return "stad-groningen";
    case "lenen":
      return "stad-rotterdam";
    default:
      return "heelal";
  }
}

const DEEL: Partial<Record<Stap, string>> = {
  intro: "Studietest",
  domein: "Deel 1 · Wie ben jij",
  tussen: "Tussenstand",
  jij: "Deel 2 · Jouw situatie",
  diploma: "Deel 2 · Jouw situatie",
  wonen: "Deel 2 · Jouw situatie",
  taal: "Deel 2 · Jouw situatie",
  inkomen: "Deel 2 · Geld",
  lenen: "Deel 2 · Geld",
  rekenen: "Bijna klaar",
};

function Story({ stap, setStap, a, setA, concept, setConcept, afronden, eerderGedaan }: StoryProps) {
  const router = useRouter();
  const nr = STORY.indexOf(stap);
  const [gekozen, setGekozen] = useState<number | null>(null);
  const bezig = useRef(false);
  const vragen = a.domein ? VRAGEN[a.domein] : VRAGEN.twijfel;
  const vraagNr = stap.startsWith("vraag:") ? Number(stap.slice(6)) : null;
  const zet = <K extends keyof Profiel>(k: K, v: Profiel[K]) => setConcept((c) => ({ ...c, [k]: v }));
  const stand = useMemo(() => leider(a), [a]);

  const ga = useCallback(
    (n: number) => {
      setGekozen(null);
      bezig.current = false;
      setStap(STORY[Math.max(0, Math.min(STORY.length - 1, n))]);
    },
    [setStap],
  );
  const volgende = useCallback(() => ga(nr + 1), [ga, nr]);
  const vorige = useCallback(() => ga(nr - 1), [ga, nr]);

  /** Eén tik: kort laten zien wat je koos, dan door */
  const kies = useCallback(
    (i: number, actie: () => void) => {
      if (bezig.current) return;
      bezig.current = true;
      setGekozen(i);
      tril(12);
      actie();
      setTimeout(() => ga(nr + 1), 420);
    },
    [ga, nr],
  );

  // Het 3D-kompas alvast laden tijdens de laatste vragen, zodat het meteen draait
  useEffect(() => {
    if (stap === "inkomen" || stap === "lenen") void import("@/components/three/Kompas3D");
  }, [stap]);

  // De foto van de volgende stap alvast ophalen, zodat hij er meteen is
  useEffect(() => {
    const volgendeStap = STORY[nr + 1];
    if (!volgendeStap) return;
    const img = new Image();
    img.src = `/fotos/${fotoVoor(volgendeStap, a)}-800.webp`;
  }, [nr, a]);

  // Berekenen-scherm: even laten zien, dan de uitslag
  useEffect(() => {
    if (stap !== "rekenen") return;
    const t = setTimeout(afronden, 3200);
    return () => clearTimeout(t);
  }, [stap, afronden]);

  // Geen scrollen van de pagina eronder zolang de story open is
  useEffect(() => {
    const oud = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = oud;
    };
  }, []);

  const foto = fotoVoor(stap, a);
  let boven: string | null = null;
  let vraag: React.ReactNode = null;
  let uitleg: React.ReactNode = null;
  let opties: { tekst: string; aan: boolean; actie: () => void }[] = [];
  let inhoud: React.ReactNode = null;
  let knop: { tekst: string; actie: () => void; uit?: boolean } | null = null;

  if (stap === "intro") {
    boven = "Vier minuten · zeven vragen";
    vraag = (
      <>
        Waar ga <Accent>jij</Accent> studeren?
      </>
    );
    uitleg = (
      <>
        Ontdek welke richting bij je past. Daarna halen we uit alle universitaire bachelors jouw beste matches, met
        toelating, kosten en reistijd erbij.
      </>
    );
    knop = { tekst: eerderGedaan ? "Opnieuw beginnen" : "Start de test", actie: volgende };
  } else if (stap === "domein") {
    boven = "Om te beginnen";
    vraag = (
      <>
        Wat past het <Accent>best</Accent> bij jou?
      </>
    );
  } else if (vraagNr !== null) {
    const v = vragen[vraagNr];
    boven = `Vraag ${vraagNr + 1} van ${vragen.length}`;
    vraag = <Nadruk tekst={v.vraag} nadruk={v.nadruk} />;
    opties = v.antwoorden.map((x, i) => ({
      tekst: x.tekst,
      aan: a.keuzes[vraagNr] === i,
      actie: () =>
        setA((y) => {
          const keuzes = [...y.keuzes];
          keuzes[vraagNr] = i;
          return { ...y, keuzes };
        }),
    }));
  } else if (stap === "tussen") {
    boven = "Halverwege";
    vraag = (
      <>
        Je kompas wijst al <Accent>ergens</Accent> heen.
      </>
    );
    inhoud = <Tussenstand stand={stand.slice(0, 3)} />;
    uitleg = <>Nog een paar korte vragen over je diploma, wonen en geld. Dan rekenen we alles per studie uit.</>;
    knop = { tekst: "Verder", actie: volgende };
  } else if (stap === "jij") {
    boven = "Over jou";
    vraag = (
      <>
        Hoe heet je, en <Accent>waar woon je</Accent>?
      </>
    );
    uitleg = <>Dan rekenen we de reistijd naar elke universiteit uit.</>;
    inhoud = (
      <div className="space-y-3">
        <input
          value={concept.naam}
          onChange={(e) => zet("naam", e.target.value)}
          placeholder="Je voornaam (mag leeg blijven)"
          autoComplete="given-name"
          className="focus-ring w-full rounded-xl border border-line bg-card px-4 py-3 text-[16px]"
        />
        <WoonplaatsKiezer waarde={concept.woonplaats} kies={(w) => zet("woonplaats", w)} />
      </div>
    );
    knop = { tekst: "Verder", actie: volgende };
  } else if (stap === "diploma") {
    boven = "Toelating";
    vraag = (
      <>
        Wat is jouw <Accent>route</Accent> naar de universiteit?
      </>
    );
    uitleg = <>Dan checken we per studie of je profiel en vakken kloppen.</>;
    inhoud = <DiplomaKiezer waarde={concept} zet={(w) => setConcept((c) => ({ ...c, ...w }))} />;
    knop = { tekst: "Verder", actie: volgende, uit: !diplomaCompleet(concept) };
  } else if (stap === "wonen") {
    boven = "Wonen";
    vraag = (
      <>
        Ga je <Accent>op kamer</Accent>, of blijf je thuis?
      </>
    );
    opties = WONEN.map(([w, t]) => ({ tekst: t, aan: concept.wonen === w, actie: () => zet("wonen", w) }));
  } else if (stap === "taal") {
    boven = "Taal";
    vraag = (
      <>
        In welke <Accent>taal</Accent> wil je studeren?
      </>
    );
    uitleg = <>Veel bachelors zijn (ook) Engelstalig.</>;
    opties = TALEN.map(([w, t]) => ({ tekst: t, aan: concept.taal === w, actie: () => zet("taal", w) }));
  } else if (stap === "inkomen") {
    boven = "Geld";
    vraag = (
      <>
        Wat verdienen je ouders <Accent>samen</Accent> per jaar?
      </>
    );
    uitleg = (
      <>Ongeveer. Daarmee schatten we je aanvullende beurs van DUO. We slaan het alleen op je eigen toestel op.</>
    );
    opties = INKOMENS.map((i) => ({
      tekst: i.label,
      aan: concept.ouderInkomen === i.waarde,
      actie: () => zet("ouderInkomen", i.waarde),
    }));
  } else if (stap === "lenen") {
    boven = "Geld";
    vraag = (
      <>
        Hoe sta je tegenover <Accent>lenen</Accent> bij DUO?
      </>
    );
    opties = LENEN.map((l) => ({
      tekst: l.label,
      aan: concept.maxLenen === l.waarde,
      actie: () => zet("maxLenen", l.waarde),
    }));
  } else if (stap === "rekenen") {
    boven = concept.naam ? `Even geduld, ${concept.naam}` : "Even geduld";
    vraag = (
      <>
        We zoeken jouw <Accent>beste matches</Accent>.
      </>
    );
  }

  // Toetsenbord: A–E of 1–5 kiest, pijltjes bladeren
  const domeinKeuzes = stap === "domein" ? DOMEINEN : null;
  useEffect(() => {
    const toets = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const i = "abcde".indexOf(e.key.toLowerCase());
      const n = /^[1-5]$/.test(e.key) ? Number(e.key) - 1 : i;
      if (domeinKeuzes && n >= 0 && n < domeinKeuzes.length) kiesDomein(n);
      else if (n >= 0 && n < opties.length) kies(n, opties[n].actie);
      else if (e.key === "ArrowLeft" && nr > 0) vorige();
      else if ((e.key === "ArrowRight" || e.key === "Enter") && knop && !knop.uit) knop.actie();
      else if (e.key === "Escape") router.push("/");
    };
    window.addEventListener("keydown", toets);
    return () => window.removeEventListener("keydown", toets);
  });

  function kiesDomein(i: number) {
    const d = DOMEINEN[i];
    kies(i, () =>
      setA((x) => (x.domein === d.id ? x : { domein: d.id, keuzes: Array(VRAGEN[d.id].length).fill(null) })),
    );
  }

  // Vegen: naar rechts is terug, naar links is verder (als dat mag)
  const veeg = useRef<{ x: number; y: number } | null>(null);
  const veegStart = (e: React.TouchEvent) => {
    const el = e.target as HTMLElement;
    veeg.current = el.closest("input, select, textarea, [data-geen-veeg]")
      ? null
      : { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const veegEind = (e: React.TouchEvent) => {
    const v = veeg.current;
    veeg.current = null;
    if (!v) return;
    const dx = e.changedTouches[0].clientX - v.x;
    const dy = e.changedTouches[0].clientY - v.y;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    if (dx > 0 && nr > 0 && stap !== "rekenen") vorige();
    else if (dx < 0 && knop && !knop.uit) knop.actie();
  };

  const segmenten = STORY.length - 1;
  const toonKompas = stand.length > 0 && (vraagNr !== null || stap === "tussen");

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-[#07080b] licht-thema">
      {/* Op een groot scherm: dezelfde foto, vervaagd, als achtergrond */}
      <div className="absolute inset-0 hidden overflow-hidden sm:block" aria-hidden>
        <Foto
          key={foto}
          sleutel={foto}
          className="h-full w-full scale-110 object-cover opacity-40 blur-3xl fade-in"
          sizes="50vw"
        />
      </div>

      <div
        onTouchStart={veegStart}
        onTouchEnd={veegEind}
        className="story relative flex h-full w-full flex-col overflow-hidden bg-black [@media(max-height:520px)]:bg-[#0b0d12] text-white sm:h-[min(92vh,900px)] sm:w-[min(470px,94vw)] sm:rounded-[28px] sm:shadow-[0_40px_100px_-20px_rgba(0,0,0,.85)] sm:ring-1 sm:ring-white/10 [@media(max-height:520px)]:h-full [@media(max-height:520px)]:w-full [@media(max-height:520px)]:rounded-none"
      >
        {/* Foto: links op een liggende telefoon, anders schermvullend */}
        <div className="absolute inset-0 [@media(max-height:520px)]:right-1/2" aria-hidden>
          <FotoWissel sleutel={foto} />
          <div className="story-verloop absolute inset-0" />
        </div>

        {/* Voortgang in segmenten, zoals bij een story */}
        <div className="relative z-10 pt-[env(safe-area-inset-top)]">
          <div className="flex gap-1 px-3 pt-3" aria-hidden>
            {Array.from({ length: segmenten }, (_, i) => (
              <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                <div
                  className={`h-full rounded-full bg-white transition-[width] duration-500 ${i === nr ? "segment-nu" : ""}`}
                  style={{ width: i < nr ? "100%" : i === nr ? undefined : "0%" }}
                />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 px-3 pt-3">
            {nr > 0 && stap !== "rekenen" ? (
              <button
                type="button"
                onClick={vorige}
                aria-label="Vorige vraag"
                className="glas flex h-10 w-10 items-center justify-center rounded-full"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[13px] font-bold text-brand">
                SK
              </span>
            )}
            <p className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-wide text-white/90 drop-shadow">
              {vraagNr !== null ? "Deel 1 · Wie ben jij" : DEEL[stap]}
            </p>
            {toonKompas && <MiniKompas stand={stand} />}
            <Link
              href="/"
              aria-label="Test sluiten"
              className="glas flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            >
              <X className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Inhoud, onderaan het scherm (op een liggende telefoon rechts) */}
        <div
          key={stap}
          className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))] [@media(max-height:520px)]:ml-[50%] [@media(max-height:520px)]:bg-[#0b0d12]"
        >
          <div className="min-h-0 flex-1" />
          {/* Donkere gloed achter de tekst, die meegroeit met de inhoud */}
          <div className="story-tekst -mx-4 px-4 pt-24 [@media(max-height:520px)]:pt-4">
            {boven && (
              <p className="story-in text-[12px] font-bold uppercase tracking-[.14em] text-white/70">{boven}</p>
            )}
            <h1
              className="story-in mt-2 text-balance text-[30px] font-bold leading-[1.06] tracking-[-0.02em] min-[380px]:text-[34px] [@media(max-height:520px)]:text-[24px]"
              style={{ animationDelay: "40ms" }}
            >
              {vraag}
            </h1>
            {uitleg && (
              <p
                className="story-in mt-3 text-pretty text-[15.5px] leading-relaxed text-white/80"
                style={{ animationDelay: "90ms" }}
              >
                {uitleg}
              </p>
            )}

            {stap === "domein" && (
              <div className="mt-5 grid grid-cols-2 gap-2.5" role="group" aria-label="Kies wat het best bij je past">
                {DOMEINEN.map((d, i) => {
                  const aan = gekozen === i || (gekozen === null && a.domein === d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={aan}
                      onClick={() => kiesDomein(i)}
                      style={{ animationDelay: `${120 + i * 70}ms` }}
                      className={`story-in group relative flex h-[136px] flex-col justify-end overflow-hidden rounded-2xl p-3 text-left ring-2 transition-all duration-300 active:scale-[.97] min-[380px]:h-[156px] [@media(max-height:520px)]:h-[104px] ${
                        aan ? "ring-white" : "ring-white/15 hover:ring-white/50"
                      }`}
                    >
                      <Foto
                        sleutel={d.foto}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        sizes="240px"
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/0" />
                      <span
                        className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold transition-colors ${
                          aan ? "bg-white text-[#0b0d12]" : "glas"
                        }`}
                      >
                        {aan ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : LETTERS[i]}
                      </span>
                      <span className="relative text-[15px] font-bold leading-tight">{d.titel}</span>
                      <span className="relative mt-0.5 text-[12px] leading-snug text-white/75">{d.sub}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {inhoud && (
              <div
                className={`story-in mt-5 ${stap === "tussen" ? "" : "rounded-2xl bg-white p-4 text-[15px] text-ink shadow-xl"}`}
                style={{ animationDelay: "120ms" }}
              >
                {inhoud}
              </div>
            )}

            {stap === "rekenen" && <Rekenen />}

            {opties.length > 0 && (
              <ul className="mt-5 space-y-2.5" role="list">
                {opties.map((o, i) => {
                  const aan = gekozen === i || (gekozen === null && o.aan);
                  return (
                    <li key={o.tekst} style={{ animationDelay: `${110 + i * 60}ms` }} className="story-in">
                      <button
                        type="button"
                        aria-pressed={aan}
                        onClick={() => kies(i, o.actie)}
                        className={`antwoord flex w-full items-center gap-3 rounded-2xl p-2 pr-4 text-left transition-all duration-200 active:scale-[.98] ${
                          aan ? "antwoord-aan bg-white text-[#0b0d12]" : "glas"
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[14px] font-bold transition-colors ${
                            aan ? "bg-[#ff4d2e] text-white" : "bg-white/15"
                          }`}
                        >
                          {aan ? <Check className="h-4 w-4" strokeWidth={3} /> : LETTERS[i]}
                        </span>
                        <span className="flex-1 py-1.5 text-[15.5px] font-medium leading-snug">{o.tekst}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {knop && (
              <button
                type="button"
                onClick={knop.actie}
                disabled={knop.uit}
                style={{ animationDelay: "160ms" }}
                className="story-in mt-6 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-4 text-[16px] font-bold text-[#0b0d12] shadow-xl transition-[opacity,transform] hover:bg-white/90 active:scale-[.98] disabled:opacity-40"
              >
                {knop.tekst}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <div className="mt-4 flex items-center justify-between gap-3 text-[11px] text-white/50">
              <FotoBron sleutel={foto} className="min-w-0 leading-snug" />
              {nr > 0 && stap !== "rekenen" && (
                <span className="hidden shrink-0 [@media(pointer:coarse)]:inline">Veeg → om terug te gaan</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Twee fotolagen: de nieuwe vervaagt zacht over de oude heen */
function FotoWissel({ sleutel }: { sleutel: FotoSleutel }) {
  const [lagen, setLagen] = useState<FotoSleutel[]>([sleutel]);
  useEffect(() => {
    setLagen((l) => (l[l.length - 1] === sleutel ? l : [...l.filter((x) => x !== sleutel).slice(-1), sleutel]));
  }, [sleutel]);
  return (
    <>
      {lagen.map((s, i) => (
        <div key={s} className={`absolute inset-0 overflow-hidden ${i === lagen.length - 1 ? "foto-in" : ""}`}>
          <Foto
            sleutel={s}
            className="foto-drift h-full w-full object-cover"
            sizes="(min-width: 640px) 470px, 100vw"
            prioriteit={i === lagen.length - 1}
          />
        </div>
      ))}
    </>
  );
}

/** Een klein kompas rechtsboven dat live meedraait naar de richting die nu voorop ligt */
function MiniKompas({ stand }: { stand: { s: SectorId; w: number }[] }) {
  const top = stand[0];
  const hoek = HOOFDRICHTINGEN.indexOf(top.s) * (360 / HOOFDRICHTINGEN.length);
  return (
    <span
      className="glas flex h-10 max-w-[48%] items-center gap-2 rounded-full pl-1.5 pr-3"
      aria-live="polite"
      title="Hier wijst je kompas nu naartoe"
    >
      <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden>
        <circle cx="16" cy="16" r="15" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.5)" />
        <g
          style={{
            transform: `rotate(${hoek}deg)`,
            transformOrigin: "16px 16px",
            transition: "transform .9s cubic-bezier(.3,1.5,.5,1)",
          }}
        >
          <path d="M16 4 L19.5 16 L12.5 16 Z" fill="#ff4d2e" />
          <path d="M16 28 L19.5 16 L12.5 16 Z" fill="#fff" />
        </g>
        <circle cx="16" cy="16" r="1.8" fill="#0b0d12" />
      </svg>
      <span className="truncate text-[12.5px] font-semibold leading-none">
        <span className="sr-only">Je kompas wijst nu naar </span>
        {SECTOR[top.s].kort}
      </span>
    </span>
  );
}

/** Halverwege: de drie richtingen die voorop liggen, als balken */
function Tussenstand({ stand }: { stand: { s: SectorId; w: number }[] }) {
  const max = Math.max(0.01, ...stand.map((x) => x.w));
  return (
    <ol className="glas space-y-3 rounded-2xl p-4">
      {stand.map(({ s, w }, i) => (
        <li key={s}>
          <div className="flex items-baseline justify-between gap-3 text-[14px]">
            <span className="font-semibold">
              <span className="mr-2 text-white/60 tabular">{i + 1}</span>
              {SECTOR[s].naam}
            </span>
            <span className="font-bold tabular">{Math.round(w * 100)}%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
            <div
              className="balk-groei h-full rounded-full"
              style={{
                width: `${(w / max) * 100}%`,
                background: i === 0 ? "#ff4d2e" : "rgba(255,255,255,.85)",
                animationDelay: `${300 + i * 150}ms`,
              }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

const REKEN_REGELS = [
  "Je antwoorden wegen",
  "Toelatingseisen per bachelor checken",
  "Reistijd vanaf je woonplaats",
  "Studiefinanciering van DUO schatten",
];

/** Berekenen: het 3D-kompas zoekt, eronder vinken de stappen af */
function Rekenen() {
  const data = useData();
  const [klaar, setKlaar] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setKlaar((k) => Math.min(REKEN_REGELS.length, k + 1)), 700);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mt-2 flex flex-col">
      <div
        className="relative -mx-4 h-[170px] min-[380px]:h-[250px] [@media(max-height:700px)]:h-[170px] [@media(max-height:520px)]:h-[130px]"
        aria-hidden
      >
        <ZoekKompas />
      </div>
      <ul className="glas space-y-2.5 rounded-2xl p-4 text-[14.5px]" aria-live="polite">
        {REKEN_REGELS.map((r, i) => (
          <li
            key={r}
            className={`flex items-center gap-3 transition-opacity duration-300 ${i <= klaar ? "" : "opacity-35"}`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors ${
                i < klaar ? "bg-[#22c58b]" : "border border-white/40"
              }`}
            >
              {i < klaar ? (
                <Check className="h-3 w-3" strokeWidth={3.5} />
              ) : i === klaar ? (
                <span className="h-2 w-2 animate-ping rounded-full bg-white" />
              ) : null}
            </span>
            {r === REKEN_REGELS[0] && data ? `${r} tegen ${data.opleidingen.length} bachelors` : r}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Kernwoord met een kompasrode streep eronder */
function Accent({ children }: { children: React.ReactNode }) {
  return <span className="accent">{children}</span>;
}

/** Vraagtekst met één benadrukt stuk */
function Nadruk({ tekst, nadruk }: { tekst: string; nadruk?: string }) {
  if (!nadruk || !tekst.includes(nadruk)) return <>{tekst}</>;
  const [voor, na] = tekst.split(nadruk);
  return (
    <>
      {voor}
      <Accent>{nadruk}</Accent>
      {na}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Uitslag                                                              */
/* ------------------------------------------------------------------ */

function Resultaat({
  profiel,
  redenen,
  opnieuw,
}: {
  profiel: Profiel;
  redenen: Partial<Record<SectorId, string[]>>;
  opnieuw: () => void;
}) {
  const data = useData();
  const top = useMemo(
    () =>
      HOOFDRICHTINGEN.map((s) => [s, profiel.interesse[s] ?? 0] as const)
        .sort((x, y) => y[1] - x[1])
        .slice(0, 3),
    [profiel.interesse],
  );
  const matches = useMemo(() => {
    if (!data) return null;
    const alle = data.opleidingen.map((o) => bereken(o, profiel)).filter((r) => r.match.toelaatbaar);
    alle.sort((x, y) => y.match.score - x.match.score || x.reistijd - y.reistijd);
    const gezien = new Set<string>();
    return alle
      .filter((r) => (gezien.has(r.opleiding.naam) ? false : (gezien.add(r.opleiding.naam), true)))
      .slice(0, 6);
  }, [data, profiel]);
  const [eerste] = top;

  return (
    <div className="space-y-14">
      {eerste && (
        <section className="volle-breedte relative -mt-5 overflow-hidden bg-black text-white sm:-mt-8">
          <Foto
            sleutel={SECTOR_FOTO[eerste[0]]}
            className="kenburns absolute inset-0 h-full w-full object-cover opacity-80"
            sizes="100vw"
            prioriteit
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" aria-hidden />
          <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/15 to-transparent" aria-hidden />
          <div className="relative mx-auto flex min-h-[440px] max-w-6xl flex-col justify-end px-4 pb-10 pt-28 sm:min-h-[520px] sm:px-6">
            <p className="text-sm font-semibold text-white/80">
              {profiel.naam ? `${profiel.naam}, jouw` : "Jouw"} richting
            </p>
            <h1 className="mt-2 max-w-3xl text-[42px] font-bold leading-[1.02] tracking-tight sm:text-7xl">
              {SECTOR[eerste[0]].naam}
            </h1>
            <p className="mt-3 max-w-xl text-lg text-white/85">{SECTOR[eerste[0]].tekst}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="rounded-md bg-brand px-3 py-1.5 text-sm font-semibold tabular">
                <Telop tot={Math.round(eerste[1] * 100)} />% match
              </span>
              {top.slice(1).map(([s, w]) => (
                <span key={s} className="rounded-md bg-white/15 px-3 py-1.5 text-sm backdrop-blur tabular">
                  {SECTOR[s].naam} · {Math.round(w * 100)}%
                </span>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <DeelKnop profiel={profiel} />
              <button
                type="button"
                onClick={opnieuw}
                className="inline-flex items-center gap-2 rounded-md bg-white/15 px-4 py-2.5 text-sm font-medium backdrop-blur hover:bg-white/25"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Test opnieuw doen
              </button>
            </div>
            <FotoBron sleutel={SECTOR_FOTO[eerste[0]]} className="mt-6 text-[11px] text-white/60" />
          </div>
        </section>
      )}

      <section className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <h2 className="kop text-3xl">Waarom deze richtingen?</h2>
          <p className="mt-1 text-muted">Op basis van wat je antwoordde.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {top.map(([s, w], i) => (
              <article key={s} className="kaart overflow-hidden">
                <Foto sleutel={SECTOR_FOTO[s]} className="aspect-[4/3] w-full object-cover" sizes="300px" />
                <div className="p-4">
                  <p className="text-sm font-semibold text-brand tabular">
                    {i + 1}. {Math.round(w * 100)}%
                  </p>
                  <h3 className="kop mt-0.5 text-lg leading-tight">{SECTOR[s].naam}</h3>
                  {(redenen[s] ?? []).length > 0 ? (
                    <ul className="mt-3 space-y-1.5 text-sm">
                      {[...new Set(redenen[s])].slice(0, 3).map((r) => (
                        <li key={r} className="flex gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" strokeWidth={3} />
                          {r.charAt(0).toUpperCase() + r.slice(1)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-muted">{SECTOR[s].tekst}</p>
                  )}
                  <Link
                    href={`/zoeken?sector=${s}`}
                    className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
                  >
                    Bekijk bachelors <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className="kaart p-3">
          <p className="px-2 pt-2 text-sm font-semibold">Je hele kompas</p>
          <KompasRadar interesse={profiel.interesse} />
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="kop text-3xl">Je beste matches</h2>
            <p className="mt-1 text-muted">
              Uit {data ? data.opleidingen.length : "…"} bachelors, met toelating, kosten en reistijd erbij.
            </p>
          </div>
          <Link href="/zoeken" className="shrink-0 text-sm font-semibold text-brand hover:underline">
            Alle matches
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matches ? matches.map((r, i) => <OpleidingKaart key={r.opleiding.id} r={r} index={i} />) : <KaartSkelet />}
        </div>
        <p className="mt-6 text-sm text-muted">
          Je match-score rekent ook met geld, op basis van een schatting van je studiefinanciering.{" "}
          <Link href="/geld" className="font-medium text-brand hover:underline">
            Reken het precies uit bij Geld & DUO
          </Link>
          .
        </p>
      </section>
    </div>
  );
}

/** Getal dat van 0 naar het doel optelt */
function Telop({ tot }: { tot: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(tot);
    let raf = 0;
    const start = performance.now();
    const stap = (t: number) => {
      const p = Math.min(1, (t - start) / 1400);
      setN(Math.round(tot * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(stap);
    };
    raf = requestAnimationFrame(stap);
    return () => cancelAnimationFrame(raf);
  }, [tot]);
  return <>{n}</>;
}

function DeelKnop({ profiel }: { profiel: Profiel }) {
  const [gekopieerd, setGekopieerd] = useState(false);
  const deel = async () => {
    const top = HOOFDRICHTINGEN.map((s) => [s, profiel.interesse[s] ?? 0] as const)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 3);
    const tekst = `Mijn StudieKompas:\n${top.map(([s, w], i) => `${i + 1}. ${SECTOR[s].naam} (${Math.round(w * 100)}%)`).join("\n")}\nDoe de studietest ook:`;
    const url = `${window.location.origin}/vragenlijst`;
    try {
      if (navigator.share) await navigator.share({ title: "Mijn StudieKompas", text: tekst, url });
      else {
        await navigator.clipboard.writeText(`${tekst} ${url}`);
        setGekopieerd(true);
        setTimeout(() => setGekopieerd(false), 2500);
      }
    } catch {
      /* geannuleerd */
    }
  };
  return (
    <button
      type="button"
      onClick={deel}
      className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-[#0b0d12] hover:bg-white/90"
    >
      {gekopieerd ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
      {gekopieerd ? "Gekopieerd" : "Deel je uitslag"}
    </button>
  );
}
