import type { MetadataRoute } from "next";

/** Maakt StudieKompas installeerbaar als app (Android, iPhone, Windows, Mac) */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "StudieKompas – kies je universitaire studie",
    short_name: "StudieKompas",
    description:
      "Doe de studietest, vergelijk alle universitaire bachelors en zie wat je studie kost en wat DUO betaalt.",
    start_url: "/?bron=app",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "nl",
    dir: "ltr",
    categories: ["education", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Studietest",
        short_name: "Test",
        url: "/vragenlijst?bron=snelkoppeling",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Opleidingen zoeken",
        short_name: "Zoeken",
        url: "/zoeken?bron=snelkoppeling",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Geld & DUO",
        short_name: "Geld",
        url: "/geld?bron=snelkoppeling",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Kamer vinden",
        short_name: "Kamer",
        url: "/kamer?bron=snelkoppeling",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
