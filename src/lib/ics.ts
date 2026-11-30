import type { Opleiding } from "./types";

const twee = (n: number) => String(n).padStart(2, "0");

export interface Afspraak {
  uid: string;
  /** YYYY-MM-DD, hele dag */
  datum: string;
  titel: string;
  plaats?: string;
  url?: string | null;
  /** Melding een dag van tevoren */
  herinnering?: string;
}

/** Maakt een .ics-bestand met afspraken van een hele dag (werkt in Google Agenda, Apple Agenda en Outlook) */
export function maakIcsAfspraken(afspraken: Afspraak[]): string {
  const nu = new Date();
  const stempel = `${nu.getUTCFullYear()}${twee(nu.getUTCMonth() + 1)}${twee(nu.getUTCDate())}T${twee(nu.getUTCHours())}${twee(nu.getUTCMinutes())}00Z`;
  const dag = (d: string) => d.replaceAll("-", "");
  const volgende = (d: string) => new Date(Date.parse(d) + 86_400_000).toISOString().slice(0, 10).replaceAll("-", "");
  const tekst = (s: string) => s.replace(/([,;\\])/g, "\\$1");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StudieKompas//NL",
    "CALSCALE:GREGORIAN",
    ...afspraken.flatMap((a) => [
      "BEGIN:VEVENT",
      `UID:${a.uid}-${dag(a.datum)}@studiekompas`,
      `DTSTAMP:${stempel}`,
      `DTSTART;VALUE=DATE:${dag(a.datum)}`,
      `DTEND;VALUE=DATE:${volgende(a.datum)}`,
      `SUMMARY:${tekst(a.titel)}`,
      ...(a.plaats ? [`LOCATION:${tekst(a.plaats)}`] : []),
      ...(a.url ? [`URL:${a.url}`] : []),
      ...(a.herinnering
        ? ["BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${tekst(a.herinnering)}`, "END:VALARM"]
        : []),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ].join("\r\n");
}

/** Maakt een .ics-bestand voor een of meer open dagen. */
export function maakIcs(items: { datum: string; opleiding: Opleiding }[]): string {
  return maakIcsAfspraken(
    items.map(({ datum, opleiding: o }) => ({
      uid: o.id,
      datum,
      titel: `Open dag ${o.naam} (${o.instelling.naam})`,
      plaats: o.plaats.naam,
      url: o.url ?? o.instelling.url,
      herinnering: `Morgen: open dag ${o.naam}`,
    })),
  );
}

export function downloadIcs(bestandsnaam: string, inhoud: string) {
  const url = URL.createObjectURL(new Blob([inhoud], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = bestandsnaam.replace(/[^\w.-]+/g, "-");
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
