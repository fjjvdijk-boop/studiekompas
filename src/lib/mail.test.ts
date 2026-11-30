import { describe, expect, it } from "vitest";
import { DEADLINES } from "@/data/deadlines";
import { mailsVoorVandaag, welkomMail, type Ontvanger } from "./mail";
import type { Opleiding } from "./types";

const opleiding = {
  id: "x1",
  naam: "Geneeskunde",
  instelling: { naam: "Universiteit Utrecht", soort: "wo", url: null },
  plaats: { naam: "Utrecht", provincie: "Utrecht", lat: 52, lng: 5 },
} as unknown as Opleiding;

const iedereen: Ontvanger = { naam: "Sam", soorten: ["open_dagen", "deadlines"], afmeldToken: "abc-token" };
const basis = "https://studiekompas.test";

describe("e-mails", () => {
  it("herinnert een week en een dag voor een geplande open dag", () => {
    const open = [{ opleiding, datum: "2027-03-20" }];
    expect(mailsVoorVandaag("2027-03-13", iedereen, open, basis).map((m) => m.sleutel)).toEqual([
      "opendag:2027-03-20:7",
    ]);
    expect(mailsVoorVandaag("2027-03-19", iedereen, open, basis)[0].onderwerp).toMatch(/^Morgen: open dag Geneeskunde/);
    expect(mailsVoorVandaag("2027-03-15", iedereen, open, basis)).toEqual([]);
  });
  it("stuurt deadlines op de geplande dagen", () => {
    for (const d of DEADLINES)
      for (const dag of d.mailOp) {
        const mails = mailsVoorVandaag(dag, iedereen, [], basis);
        expect(mails.some((m) => m.sleutel === `deadline:${d.sleutel}:${dag}`)).toBe(true);
        expect(dag < d.datum).toBe(true);
      }
  });
  it("stuurt alleen wat je hebt aangevinkt", () => {
    const alleenOpenDagen = { ...iedereen, soorten: ["open_dagen" as const] };
    expect(mailsVoorVandaag(DEADLINES[0].mailOp[0], alleenOpenDagen, [], basis)).toEqual([]);
    const niets = { ...iedereen, soorten: [] };
    expect(mailsVoorVandaag("2027-03-13", niets, [{ opleiding, datum: "2027-03-20" }], basis)).toEqual([]);
  });
  it("zet in elke mail een afmeldlink en ontsnapt namen", () => {
    const m = welkomMail({ ...iedereen, naam: "<script>" }, "2026-12-01", basis);
    expect(m.html).toContain(`${basis}/api/afmelden?token=abc-token`);
    expect(m.html).not.toContain("<script>");
    expect(m.html).toContain("15 januari 2027");
  });
});
