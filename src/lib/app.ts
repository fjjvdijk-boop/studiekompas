"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Alles rond "StudieKompas als app": installeren, en weten of je de app vanaf je beginscherm gebruikt.
 * Android/Chrome geeft een installatie-event (beforeinstallprompt); op de iPhone moet je het zelf doen via Delen.
 */
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let installEvent: InstallEvent | null = null;
const luisteraars = new Set<() => void>();
const meld = () => luisteraars.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // wij tonen zelf een mooie knop
    installEvent = e as InstallEvent;
    meld();
  });
  window.addEventListener("appinstalled", () => {
    installEvent = null;
    meld();
  });
}

/** Draait StudieKompas als geïnstalleerde app (vanaf het beginscherm)? */
export function isApp(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function useInstalleren() {
  const kanPrompt = useSyncExternalStore(
    (l) => {
      luisteraars.add(l);
      return () => luisteraars.delete(l);
    },
    () => installEvent !== null,
    () => false,
  );
  const [omgeving, setOmgeving] = useState({ app: false, ios: false });
  useEffect(() => setOmgeving({ app: isApp(), ios: isIos() }), []);

  const installeer = async () => {
    if (!installEvent) return false;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    installEvent = null;
    meld();
    return outcome === "accepted";
  };

  return {
    /** Al geïnstalleerd en vanaf het beginscherm geopend */
    isApp: omgeving.app,
    /** Android/Chrome/Edge: we kunnen de installatie zelf starten */
    kanInstalleren: kanPrompt,
    /** iPhone/iPad: uitleg tonen (Delen → Zet op beginscherm) */
    ios: omgeving.ios && !omgeving.app,
    installeer,
  };
}

/** Een klein trilletje bij een tik (alleen Android ondersteunt dit) */
export function tril(ms = 8) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator && isApp()) navigator.vibrate(ms);
  } catch {
    /* niet ondersteund */
  }
}
