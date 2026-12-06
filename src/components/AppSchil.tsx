"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { isApp } from "@/lib/app";

/**
 * Wat StudieKompas als app laat werken: de service worker (offline), een melding zonder internet,
 * een melding bij een nieuwe versie, en een zachte overgang tussen pagina's.
 */
export function AppSchil({ children }: { children: React.ReactNode }) {
  const pad = usePathname();
  const [offline, setOffline] = useState(false);
  const [update, setUpdate] = useState<ServiceWorker | null>(null);

  // Blokken onder de vouw glijden zacht in beeld zodra je ernaartoe scrolt
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      (items) => {
        for (const i of items)
          if (i.isIntersecting) {
            i.target.classList.add("onthul-in");
            io.unobserve(i.target);
          }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    const t = setTimeout(() => {
      const hoogte = window.innerHeight;
      document.querySelectorAll<HTMLElement>("main section:not([data-vast]), main .onthul-mij").forEach((el) => {
        if (el.getBoundingClientRect().top < hoogte * 0.92 || el.closest("[data-vast]")) return;
        el.classList.add("onthul");
        io.observe(el);
      });
    }, 60);
    return () => {
      clearTimeout(t);
      io.disconnect();
    };
  }, [pad]);

  useEffect(() => {
    if (isApp()) document.documentElement.classList.add("app-modus");

    const zet = () => setOffline(!navigator.onLine);
    zet();
    window.addEventListener("online", zet);
    window.addEventListener("offline", zet);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      let herladen = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (herladen) return;
        herladen = true;
        window.location.reload();
      });
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => {
          const bekijk = (w: ServiceWorker | null) => {
            if (!w) return;
            w.addEventListener("statechange", () => {
              // Alleen een melding als er al een oude versie draaide
              if (w.state === "installed" && navigator.serviceWorker.controller) setUpdate(w);
            });
          };
          if (reg.waiting && navigator.serviceWorker.controller) setUpdate(reg.waiting);
          reg.addEventListener("updatefound", () => bekijk(reg.installing));
          // Elk uur kijken of er een nieuwe versie is
          const t = setInterval(() => void reg.update(), 60 * 60 * 1000);
          return () => clearInterval(t);
        })
        .catch(() => {
          /* geen service worker: de site werkt gewoon online */
        });
    }
    return () => {
      window.removeEventListener("online", zet);
      window.removeEventListener("offline", zet);
    };
  }, []);

  return (
    <>
      <div key={pad} className="pagina-in">
        {children}
      </div>
      {(offline || update) && (
        <div
          role="status"
          className="fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[1500] mx-auto flex max-w-md items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-bg shadow-xl lg:bottom-6"
        >
          {update ? (
            <>
              <RefreshCw className="h-4 w-4 shrink-0" />
              <span className="flex-1">Er is een nieuwe versie van StudieKompas.</span>
              <button
                type="button"
                onClick={() => update.postMessage("nu-bijwerken")}
                className="min-h-9 rounded-md bg-brand px-3 font-semibold text-white"
              >
                Vernieuwen
              </button>
            </>
          ) : (
            <>
              <WifiOff className="h-4 w-4 shrink-0" />
              <span>Geen internet. Je ziet wat je eerder hebt geopend.</span>
            </>
          )}
        </div>
      )}
    </>
  );
}
