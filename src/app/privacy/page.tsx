import { PaginaKop } from "@/components/ui";

export const metadata = { title: "Privacy", description: "Welke gegevens StudieKompas bewaart en waarom." };

export default function Privacy() {
  return (
    <div className="max-w-2xl">
      <PaginaKop label="Privacy" titel="Wat we bewaren, en waarom" />
      <div className="space-y-7 text-[15px] leading-relaxed">
        <section>
          <h2 className="kop mb-2 text-xl">Zonder account</h2>
          <p>
            Je profiel, je antwoorden op de studietest en je lijst worden alleen in je eigen browser bewaard. Wij zien
            daar niets van.
          </p>
        </section>
        <section>
          <h2 className="kop mb-2 text-xl">Met een account</h2>
          <p>
            Log je in met Google of met een inloglink, dan bewaren we je e-mailadres, je naam (als je die invult), je
            profiel, je lijst en de open dagen die je plant. Dat doen we bij Supabase, zodat je alles op al je apparaten
            ziet. Van Google krijgen we alleen je naam en e-mailadres, niet je wachtwoord.
          </p>
        </section>
        <section>
          <h2 className="kop mb-2 text-xl">E-mail</h2>
          <p>
            We mailen je alleen als je daar zelf toestemming voor geeft: herinneringen voor je open dagen en/of
            belangrijke deadlines (Studielink, DUO, kamer zoeken). We bewaren wanneer je toestemming gaf. Onderaan elke
            mail staat een afmeldlink; afmelden werkt meteen. De mails worden verstuurd via Resend. We sturen nooit
            reclame en geven je adres aan niemand door.
          </p>
        </section>
        <section>
          <h2 className="kop mb-2 text-xl">Verwijderen</h2>
          <p>
            In je profiel kun je je account verwijderen. Dan verdwijnen je e-mailadres, profiel, lijst en de lijst met
            verstuurde mails meteen en definitief.
          </p>
        </section>
        <p className="text-sm text-muted">
          StudieKompas is gemaakt als eindopdracht Informatica (6 vwo). Vragen? Neem contact op via de broncode op
          GitHub.
        </p>
      </div>
    </div>
  );
}
