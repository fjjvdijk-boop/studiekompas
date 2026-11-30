/**
 * E-mails van StudieKompas. Alleen naar mensen die toestemming hebben gegeven, en altijd met een afmeldlink.
 *
 * - welkomstmail: meteen nadat je toestemming geeft
 * - open dagen: 7 dagen en 1 dag voor een open dag die je bij een favoriet hebt gepland
 * - deadlines: Studielink, DUO en kamer zoeken (zie src/data/deadlines.ts)
 *
 * Dit bestand rekent alleen uit WAT er verstuurd moet worden. Versturen gebeurt in de API-routes (via Resend).
 */
import { DEADLINES, type Deadline } from "@/data/deadlines";
import { datumTekst, plaatsNaam, telDagenOp } from "./bereken";
import type { Opleiding } from "./types";

export type MailSoort = "open_dagen" | "deadlines";
export const MAIL_SOORTEN: { id: MailSoort; titel: string; tekst: string }[] = [
  {
    id: "open_dagen",
    titel: "Herinneringen voor je open dagen",
    tekst: "Een week en een dag voor een open dag die je hebt gepland.",
  },
  {
    id: "deadlines",
    titel: "Belangrijke deadlines",
    tekst: "Aanmelden in Studielink, studiefinanciering bij DUO en op tijd een kamer zoeken. Zo'n zes mails per jaar.",
  },
];

/** Hoeveel dagen van tevoren we een open dag in herinnering brengen */
export const OPEN_DAG_VOORAF = [7, 1] as const;

export interface Ontvanger {
  naam: string;
  soorten: MailSoort[];
  afmeldToken: string;
}

export interface Mail {
  /** Uniek per persoon: dezelfde sleutel wordt nooit twee keer verstuurd */
  sleutel: string;
  onderwerp: string;
  html: string;
  tekst: string;
}

export interface GeplandeOpenDag {
  opleiding: Opleiding;
  datum: string;
}

/** Welke mails moet deze persoon vandaag krijgen? */
export function mailsVoorVandaag(
  vandaag: string,
  ontvanger: Ontvanger,
  openDagen: GeplandeOpenDag[],
  basis: string,
): Mail[] {
  const mails: Mail[] = [];
  if (ontvanger.soorten.includes("open_dagen")) {
    for (const dagen of OPEN_DAG_VOORAF) {
      const doel = telDagenOp(vandaag, dagen);
      const deze = openDagen.filter((o) => o.datum === doel);
      if (deze.length) mails.push(openDagMail(ontvanger, deze, dagen, basis));
    }
  }
  if (ontvanger.soorten.includes("deadlines")) {
    for (const d of DEADLINES) if (d.mailOp.includes(vandaag)) mails.push(deadlineMail(ontvanger, d, vandaag, basis));
  }
  return mails;
}

// ------------------------------------------------------------------ de mails zelf

const ontsnap = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const absoluut = (url: string, basis: string) => (url.startsWith("/") ? basis + url : url);

export const afmeldUrl = (token: string, basis: string) => `${basis}/api/afmelden?token=${encodeURIComponent(token)}`;

/** "vrijdag 15 januari 2027" */
const metJaar = (d: string) => datumTekst(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const hoi = (naam: string) => `Hoi${naam ? " " + ontsnap(naam) : ""}!`;

/** De opmaak die alle mails delen: wit kaartje, blauwe knop, afmeldlink onderaan */
function sjabloon(inhoud: string, o: Ontvanger, basis: string) {
  return `<!doctype html><html lang="nl"><body style="margin:0;background:#f3f4f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0b0d12">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr><td align="center" style="padding:28px 14px">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:540px;background:#ffffff;border-radius:16px;padding:28px">
<tr><td style="font-size:19px;font-weight:700;letter-spacing:-0.02em;padding-bottom:18px">StudieKompas</td></tr>
${inhoud}
</table>
<p style="max-width:540px;font-size:12px;line-height:1.5;color:#5a6170;margin:16px auto 0">
Je krijgt deze mail omdat je in StudieKompas toestemming hebt gegeven voor herinneringen.
<a href="${afmeldUrl(o.afmeldToken, basis)}" style="color:#5a6170">Afmelden</a> ·
<a href="${basis}/profiel" style="color:#5a6170">Instellingen</a> ·
<a href="${basis}/privacy" style="color:#5a6170">Privacy</a>
</p></td></tr></table></body></html>`;
}

const alinea = (html: string) =>
  `<tr><td style="font-size:16px;line-height:1.55;padding-bottom:14px">${html}</td></tr>`;

const knop = (label: string, url: string) =>
  `<tr><td style="padding:6px 0 18px"><a href="${url}" style="display:inline-block;background:#2541ff;color:#ffffff;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:8px">${ontsnap(label)}</a></td></tr>`;

const kaartje = (boven: string, titel: string, onder: string, url?: string) =>
  `<tr><td style="padding:14px 16px;border:1px solid #e3e5ea;border-radius:12px">
<div style="font-size:12px;font-weight:600;color:#2541ff">${boven}</div>
<div style="font-size:17px;font-weight:700;margin:3px 0">${titel}</div>
<div style="font-size:14px;color:#5a6170">${onder}</div>
${url ? `<a href="${url}" style="display:inline-block;margin-top:8px;color:#2541ff;font-weight:600;text-decoration:none">Bekijken →</a>` : ""}
</td></tr><tr><td style="height:10px"></td></tr>`;

function openDagMail(o: Ontvanger, items: GeplandeOpenDag[], dagen: number, basis: string): Mail {
  const wanneer = dagen === 1 ? "morgen" : `over ${dagen} dagen`;
  const eerste = items[0];
  const onderwerp =
    items.length === 1
      ? `${dagen === 1 ? "Morgen" : `Over ${dagen} dagen`}: open dag ${eerste.opleiding.naam}`
      : `${dagen === 1 ? "Morgen" : `Over ${dagen} dagen`}: ${items.length} open dagen`;
  const tip =
    dagen === 1
      ? "Tip: schrijf vooraf drie vragen op, bijvoorbeeld hoeveel contacturen je hebt en hoe het eerste jaar eruitziet. Na afloop kun je in de app een cijfer en notitie geven."
      : "Heb je je al aangemeld voor de open dag op de site van de universiteit? Vaak moet dat vooraf. Plan ook je reis alvast.";
  const html = sjabloon(
    alinea(`${hoi(o.naam)} Je gaat ${wanneer} naar een open dag, op <strong>${datumTekst(eerste.datum)}</strong>.`) +
      items
        .map((x) =>
          kaartje(
            "Open dag",
            ontsnap(x.opleiding.naam),
            `${ontsnap(x.opleiding.instelling.naam)}, ${ontsnap(plaatsNaam(x.opleiding.plaats.naam))}`,
            `${basis}/opleiding/${x.opleiding.id}`,
          ),
        )
        .join("") +
      alinea(`<span style="font-size:14px;color:#5a6170">${tip}</span>`),
    o,
    basis,
  );
  const tekst = `${onderwerp}\n\n${items.map((x) => `- ${x.opleiding.naam}, ${x.opleiding.instelling.naam}`).join("\n")}\n\n${tip}\n\nAfmelden: ${afmeldUrl(o.afmeldToken, basis)}`;
  return { sleutel: `opendag:${eerste.datum}:${dagen}`, onderwerp, html, tekst };
}

function deadlineMail(o: Ontvanger, d: Deadline, vandaag: string, basis: string): Mail {
  const laatste = d.mailOp[d.mailOp.length - 1] === vandaag;
  const onderwerp = `${laatste ? "Bijna zover" : "Zet in je agenda"}: ${d.titel.toLowerCase()} vóór ${datumTekst(d.datum, { day: "numeric", month: "long" })}`;
  const html = sjabloon(
    alinea(`${hoi(o.naam)} ${laatste ? "Nog even en dan is het zover." : "Een belangrijke datum komt eraan."}`) +
      kaartje(`Deadline: ${metJaar(d.datum)}`, ontsnap(d.titel), ontsnap(d.tekst)) +
      knop(d.link.label, absoluut(d.link.url, basis)),
    o,
    basis,
  );
  const tekst = `${onderwerp}\n\n${d.tekst}\n\n${d.link.label}: ${absoluut(d.link.url, basis)}\n\nAfmelden: ${afmeldUrl(o.afmeldToken, basis)}`;
  return { sleutel: `deadline:${d.sleutel}:${vandaag}`, onderwerp, html, tekst };
}

/** Welkomstmail: wat je kunt verwachten, en de eerstvolgende deadlines */
export function welkomMail(o: Ontvanger, vandaag: string, basis: string): Mail {
  const komend = DEADLINES.filter((d) => d.datum >= vandaag).slice(0, 4);
  const wat = o.soorten
    .map((s) => `<li style="margin-bottom:4px">${MAIL_SOORTEN.find((x) => x.id === s)!.titel}</li>`)
    .join("");
  const html = sjabloon(
    alinea(`${hoi(o.naam)} Leuk dat je StudieKompas gebruikt. Vanaf nu sturen we je af en toe een herinnering:`) +
      `<tr><td style="font-size:16px;padding-bottom:14px"><ul style="margin:0;padding-left:20px">${wat}</ul></td></tr>` +
      (o.soorten.includes("deadlines") && komend.length
        ? alinea("<strong>Deze data komen eraan:</strong>") +
          komend.map((d) => kaartje(metJaar(d.datum), ontsnap(d.titel), ontsnap(d.link.label))).join("")
        : "") +
      (o.soorten.includes("open_dagen")
        ? alinea(
            "Plan een open dag bij een opleiding in je lijst (het hartje), dan krijg je een week en een dag van tevoren een mailtje.",
          )
        : "") +
      knop("Naar StudieKompas", basis),
    o,
    basis,
  );
  const tekst = `Welkom bij StudieKompas! Je krijgt herinneringen voor: ${o.soorten.join(", ")}.\n\nAfmelden: ${afmeldUrl(o.afmeldToken, basis)}`;
  return { sleutel: "welkom", onderwerp: "Welkom bij StudieKompas: zo houden we je op de hoogte", html, tekst };
}

/** Versturen via Resend (https://resend.com). Geeft een foutmelding terug, of null als het gelukt is. */
export async function verstuur(
  aan: string,
  mail: Mail,
  afmeldLink: string,
  sleutel = process.env.RESEND_API_KEY,
): Promise<string | null> {
  if (!sleutel) return "RESEND_API_KEY ontbreekt";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${sleutel}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_VAN ?? "StudieKompas <onboarding@resend.dev>",
      to: aan,
      subject: mail.onderwerp,
      html: mail.html,
      text: mail.tekst,
      // Afmelden met één klik in Gmail en Apple Mail
      headers: { "List-Unsubscribe": `<${afmeldLink}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    }),
  });
  return res.ok ? null : `Resend ${res.status}: ${(await res.text()).slice(0, 200)}`;
}
