import Link from "next/link";
import { MailX } from "lucide-react";

export const metadata = { title: "Afgemeld", robots: { index: false } };

export default async function Afgemeld({ searchParams }: { searchParams: Promise<{ fout?: string }> }) {
  const { fout } = await searchParams;
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand">
        <MailX className="h-6 w-6" />
      </span>
      <h1 className="kop mt-5 text-3xl">{fout ? "Afmelden lukte niet" : "Je bent afgemeld"}</h1>
      <p className="mt-3 text-muted">
        {fout
          ? "De afmeldlink is ongeldig of verlopen. Log in en zet de mails uit in je profiel."
          : "Je krijgt geen mail meer van StudieKompas. Toch weer herinneringen? Dat zet je aan in je profiel."}
      </p>
      <Link
        href="/profiel"
        className="mt-8 inline-flex min-h-12 items-center rounded-md bg-brand px-6 font-semibold text-white hover:bg-brand-2"
      >
        Naar je profiel
      </Link>
    </div>
  );
}
