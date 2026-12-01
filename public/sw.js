/*
 * StudieKompas service worker: laat de app offline werken en snel opstarten.
 *
 * - Pagina's: eerst het netwerk (altijd actueel), zonder internet de bewaarde versie, anders /offline.html
 * - Code, iconen, foto's en lettertypes: één keer downloaden, daarna uit de cache (de bestandsnamen veranderen bij een update)
 * - De opleidingendata: meteen uit de cache, en op de achtergrond bijwerken
 * - /api/ (inloggen, mail) en andere websites: nooit cachen
 */
const VERSIE = "v2";
const SCHIL = `studiekompas-schil-${VERSIE}`;
const PAGINAS = `studiekompas-paginas-${VERSIE}`;
const BESTANDEN = `studiekompas-bestanden-${VERSIE}`;
const VOORAF = ["/", "/offline.html", "/zoeken", "/vragenlijst", "/geld", "/kamer", "/data/opleidingen.json", "/icons/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(SCHIL)
      .then((c) => Promise.allSettled(VOORAF.map((u) => c.add(new Request(u, { cache: "reload" })))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((namen) =>
        Promise.all(namen.filter((n) => n.startsWith("studiekompas-") && !n.endsWith(VERSIE)).map((n) => caches.delete(n))),
      )
      .then(() => self.clients.claim()),
  );
});

const metTijdslimiet = (belofte, ms) =>
  Promise.race([belofte, new Promise((_, nee) => setTimeout(() => nee(new Error("te traag")), ms))]);

async function netwerkEerst(verzoek, cacheNaam, fallback) {
  const cache = await caches.open(cacheNaam);
  try {
    const antwoord = await metTijdslimiet(fetch(verzoek), 6000);
    if (antwoord.ok) cache.put(verzoek, antwoord.clone());
    return antwoord;
  } catch {
    return (
      (await cache.match(verzoek)) ||
      (await caches.match(verzoek, { ignoreSearch: true })) ||
      (fallback ? await caches.match(fallback) : undefined) ||
      new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })
    );
  }
}

async function cacheEerst(verzoek) {
  const cache = await caches.open(BESTANDEN);
  const bewaard = await cache.match(verzoek);
  if (bewaard) return bewaard;
  const antwoord = await fetch(verzoek);
  if (antwoord.ok) cache.put(verzoek, antwoord.clone());
  return antwoord;
}

async function bewaardEnBijwerken(verzoek) {
  const cache = await caches.open(SCHIL);
  const bewaard = await cache.match(verzoek, { ignoreSearch: true });
  const vers = fetch(verzoek)
    .then((a) => {
      if (a.ok) cache.put(verzoek, a.clone());
      return a;
    })
    .catch(() => bewaard);
  return bewaard || vers;
}

self.addEventListener("fetch", (e) => {
  const verzoek = e.request;
  if (verzoek.method !== "GET") return;
  const url = new URL(verzoek.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (verzoek.mode === "navigate") {
    e.respondWith(netwerkEerst(verzoek, PAGINAS, "/offline.html"));
  } else if (url.pathname.startsWith("/data/")) {
    e.respondWith(bewaardEnBijwerken(verzoek));
  } else if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/fotos/") ||
    url.pathname.startsWith("/icons/") ||
    /\.(woff2?|png|webp|svg|ico)$/.test(url.pathname)
  ) {
    e.respondWith(cacheEerst(verzoek));
  } else if (verzoek.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    // Pagina-data als je binnen de app doorklikt
    e.respondWith(netwerkEerst(verzoek, PAGINAS));
  }
});

self.addEventListener("message", (e) => {
  if (e.data === "nu-bijwerken") self.skipWaiting();
});
