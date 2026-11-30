import { SITE_URL } from "@/lib/site";
import { vandaag } from "@/lib/bereken";
import { afmeldUrl, verstuur, welkomMail, type MailSoort } from "@/lib/mail";
import { beheerDb, claimMail, geefVrij, type MailProfiel } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * Stuurt de welkomstmail, vlak nadat je toestemming hebt gegeven.
 * De browser stuurt het inlogtoken mee; zo weten we zeker wie het is. Maximaal één keer per persoon.
 */
export async function POST(req: Request) {
  const db = beheerDb();
  if (!db || !process.env.RESEND_API_KEY) return Response.json({ verstuurd: false, reden: "niet ingesteld" });
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return Response.json({ fout: "Niet ingelogd" }, { status: 401 });
  const { data: u } = await db.auth.getUser(token);
  if (!u.user?.email) return Response.json({ fout: "Niet ingelogd" }, { status: 401 });

  const { data: p } = await db
    .from("profielen")
    .select("id, email, naam, mail_toestemming, mail_soorten, afmeld_token")
    .eq("id", u.user.id)
    .maybeSingle<MailProfiel>();
  if (!p?.mail_toestemming) return Response.json({ verstuurd: false, reden: "geen toestemming" });
  if (!(await claimMail(db, p.id, "welkom"))) return Response.json({ verstuurd: false, reden: "al verstuurd" });

  const basis = SITE_URL || new URL(req.url).origin;
  const ontvanger = { naam: p.naam, soorten: (p.mail_soorten ?? []) as MailSoort[], afmeldToken: p.afmeld_token };
  const fout = await verstuur(u.user.email, welkomMail(ontvanger, vandaag(), basis), afmeldUrl(p.afmeld_token, basis));
  if (fout) {
    await geefVrij(db, p.id, "welkom");
    return Response.json({ verstuurd: false, fout }, { status: 502 });
  }
  return Response.json({ verstuurd: true });
}
