import { beheerDb } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/** Account definitief verwijderen (AVG). Profiel, favorieten en verstuurde mails gaan mee (on delete cascade). */
export async function POST(req: Request) {
  const db = beheerDb();
  if (!db) return Response.json({ fout: "Niet ingesteld" }, { status: 500 });
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return Response.json({ fout: "Niet ingelogd" }, { status: 401 });
  const { data } = await db.auth.getUser(token);
  if (!data.user) return Response.json({ fout: "Niet ingelogd" }, { status: 401 });
  const { error } = await db.auth.admin.deleteUser(data.user.id);
  if (error) return Response.json({ fout: error.message }, { status: 500 });
  return Response.json({ verwijderd: true });
}
