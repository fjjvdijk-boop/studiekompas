import { SITE_URL } from "@/lib/site";
import { vandaag } from "@/lib/bereken";
import { dataOpServer } from "@/lib/data-server";
import { afmeldUrl, mailsVoorVandaag, verstuur, type GeplandeOpenDag, type MailSoort } from "@/lib/mail";
import { beheerDb, claimMail, geefVrij, type MailProfiel } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Dagelijkse taak (zie vercel.json). Stuurt iedereen MET toestemming de mails van vandaag:
 * herinneringen voor geplande open dagen (7 dagen en 1 dag vooraf) en deadlines (Studielink, DUO, kamer).
 *
 * Nodig in Vercel → Settings → Environment Variables:
 *   CRON_SECRET, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, MAIL_VAN
 * Handmatig testen voor één datum: /api/cron/herinnering?datum=2027-04-28 (met dezelfde Authorization-header).
 */
export async function GET(req: Request) {
  const geheim = process.env.CRON_SECRET;
  if (!geheim || req.headers.get("authorization") !== `Bearer ${geheim}`)
    return Response.json({ fout: "Niet toegestaan" }, { status: 401 });
  const db = beheerDb();
  if (!db || !process.env.RESEND_API_KEY)
    return Response.json({ fout: "Supabase of Resend is niet ingesteld" }, { status: 500 });

  const url = new URL(req.url);
  const dag = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("datum") ?? "")
    ? url.searchParams.get("datum")!
    : vandaag();
  const basis = SITE_URL || url.origin;

  // Alleen mensen die ja hebben gezegd
  const { data: profielen, error } = await db
    .from("profielen")
    .select("id, email, naam, mail_toestemming, mail_soorten, afmeld_token")
    .eq("mail_toestemming", true)
    .returns<MailProfiel[]>();
  if (error) return Response.json({ fout: error.message }, { status: 500 });

  const { perId } = dataOpServer();
  let verstuurd = 0;
  const fouten: string[] = [];
  for (const p of profielen ?? []) {
    let email = p.email;
    if (!email) email = (await db.auth.admin.getUserById(p.id)).data.user?.email ?? null;
    if (!email) continue;

    const { data: favs } = await db
      .from("favorieten")
      .select("opleiding_id, open_dag")
      .eq("user_id", p.id)
      .not("open_dag", "is", null);
    const openDagen: GeplandeOpenDag[] = (favs ?? []).flatMap((f) => {
      const o = perId.get(f.opleiding_id);
      return o && f.open_dag ? [{ opleiding: o, datum: f.open_dag as string }] : [];
    });

    const ontvanger = { naam: p.naam, soorten: (p.mail_soorten ?? []) as MailSoort[], afmeldToken: p.afmeld_token };
    for (const mail of mailsVoorVandaag(dag, ontvanger, openDagen, basis)) {
      if (!(await claimMail(db, p.id, mail.sleutel))) continue;
      const fout = await verstuur(email, mail, afmeldUrl(p.afmeld_token, basis));
      if (fout) {
        await geefVrij(db, p.id, mail.sleutel);
        fouten.push(fout);
      } else verstuurd++;
    }
  }
  return Response.json({ datum: dag, ontvangers: profielen?.length ?? 0, verstuurd, fouten });
}
