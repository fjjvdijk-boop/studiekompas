/**
 * Belangrijke deadlines voor wie in september 2027 aan een universitaire bachelor begint.
 * Hierover krijg je automatisch een mail, als je daar toestemming voor hebt gegeven ("deadlines").
 *
 * Bronnen: Studielink (aanmelden vóór 1 mei; numerus fixus vóór 15 januari), DUO (studiefinanciering minstens
 * 8 weken voor de start aanvragen), ROOM.nl en de lokale huisvesters (zie src/data/kamers.ts).
 */
export interface Deadline {
  sleutel: string;
  /** De deadline zelf (YYYY-MM-DD) */
  datum: string;
  titel: string;
  tekst: string;
  link: { label: string; url: string };
  /** Op welke dagen we een herinnering sturen (YYYY-MM-DD) */
  mailOp: string[];
}

export const DEADLINES: Deadline[] = [
  {
    sleutel: "fixus-2027",
    datum: "2027-01-15",
    titel: "Aanmelden voor een numerus-fixusopleiding",
    tekst:
      "Wil je een opleiding met een numerus fixus doen, zoals Geneeskunde of Tandheelkunde? Meld je dan uiterlijk 15 januari aan in Studielink. Daarna kun je niet meer meedoen aan de selectie.",
    link: { label: "Naar Studielink", url: "https://www.studielink.nl" },
    mailOp: ["2027-01-01", "2027-01-12"],
  },
  {
    sleutel: "studielink-2027",
    datum: "2027-05-01",
    titel: "Aanmelden in Studielink",
    tekst:
      "Voor de meeste bachelors moet je je uiterlijk 1 mei aanmelden in Studielink. Dan heb je recht op een studiekeuzecheck en weet je zeker dat je in september kunt beginnen. Sommige huisvesters vragen ook om een bewijs van inschrijving.",
    link: { label: "Naar Studielink", url: "https://www.studielink.nl" },
    mailOp: ["2027-04-15", "2027-04-28"],
  },
  {
    sleutel: "kamer-zoeken-2027",
    datum: "2027-05-15",
    titel: "Begin met actief een kamer zoeken",
    tekst:
      "Tussen mei en augustus komen de meeste studentenkamers vrij. Reageer op hospiteeravonden, kijk bij de huisvester van je stad en schrijf je in bij ROOM.nl als je dat nog niet hebt gedaan. Betaal nooit voordat je de kamer hebt gezien.",
    link: { label: "Stappenplan kamer vinden", url: "/kamer" },
    mailOp: ["2027-05-10"],
  },
  {
    sleutel: "duo-2027",
    datum: "2027-07-01",
    titel: "Studiefinanciering aanvragen bij DUO",
    tekst:
      "Vraag je studiefinanciering minstens 8 weken voor je begint aan, dus uiterlijk begin juli. Vraag de aanvullende beurs altijd aan, ook als je denkt dat je ouders te veel verdienen. Je hebt je DigiD nodig.",
    link: { label: "Naar DUO", url: "https://duo.nl/particulier/studiefinanciering-aanvragen.jsp" },
    mailOp: ["2027-06-10", "2027-06-28"],
  },
];
