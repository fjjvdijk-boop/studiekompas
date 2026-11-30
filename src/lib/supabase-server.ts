import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase met de service role key: mag langs de beveiliging (row level security).
 * ALLEEN op de server gebruiken (API-routes), nooit in de browser.
 */
export function beheerDb(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const sleutel = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && sleutel ? createClient(url, sleutel, { auth: { persistSession: false } }) : null;
}

/** Legt vast dat een mail verstuurd wordt. false = was al verstuurd (dan niet nog eens sturen). */
export async function claimMail(db: SupabaseClient, userId: string, sleutel: string): Promise<boolean> {
  const { error } = await db.from("verstuurde_mails").insert({ user_id: userId, sleutel });
  if (!error) return true;
  if (error.code === "23505") return false; // bestaat al
  throw new Error(error.message);
}

/** Geeft de claim weer vrij als versturen mislukte, zodat het de volgende keer opnieuw wordt geprobeerd */
export async function geefVrij(db: SupabaseClient, userId: string, sleutel: string) {
  await db.from("verstuurde_mails").delete().eq("user_id", userId).eq("sleutel", sleutel);
}

export interface MailProfiel {
  id: string;
  email: string | null;
  naam: string;
  mail_toestemming: boolean | null;
  mail_soorten: string[] | null;
  afmeld_token: string;
}
