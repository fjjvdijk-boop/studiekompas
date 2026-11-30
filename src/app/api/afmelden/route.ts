import { beheerDb } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

const geldig = (t: string | null): t is string => !!t && /^[0-9a-f-]{36}$/i.test(t);

async function afmelden(token: string | null) {
  const db = beheerDb();
  if (!db || !geldig(token)) return false;
  const { error } = await db
    .from("profielen")
    .update({ mail_toestemming: false, mail_soorten: [], toestemming_op: new Date().toISOString() })
    .eq("afmeld_token", token);
  return !error;
}

/** Klik op "Afmelden" in een mail: meteen afgemeld, zonder in te loggen */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const ok = await afmelden(url.searchParams.get("token"));
  return Response.redirect(new URL(ok ? "/afgemeld" : "/afgemeld?fout=1", url.origin), 303);
}

/** Afmelden met één klik vanuit Gmail of Apple Mail (List-Unsubscribe-Post) */
export async function POST(req: Request) {
  const ok = await afmelden(new URL(req.url).searchParams.get("token"));
  return new Response(null, { status: ok ? 200 : 400 });
}
