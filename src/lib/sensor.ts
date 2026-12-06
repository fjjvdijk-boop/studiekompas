"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isIos } from "./app";

/**
 * De bewegings- en kompassensor van je telefoon.
 * - kop: waar het noorden is, in radialen (0 = boven op je scherm); null als de telefoon dat niet weet
 * - kantel: hoe je de telefoon kantelt (voor-achter en links-rechts), in radialen
 * Op de iPhone moet je eerst toestemming geven (dat kan alleen na een tik); op Android werkt het meteen.
 */
export interface SensorData {
  kop: number | null;
  kantel: { x: number; z: number };
}

type OrientatieEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };
type MetToestemming = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

const begrens = (w: number, max: number) => Math.max(-max, Math.min(max, w));

export function useKompasSensor(opData: (d: SensorData) => void) {
  const [beschikbaar, setBeschikbaar] = useState(false);
  const [aan, setAan] = useState(false);
  const [fout, setFout] = useState("");
  const callback = useRef(opData);
  callback.current = opData;

  useEffect(() => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    setBeschikbaar(touch && typeof window.DeviceOrientationEvent !== "undefined");
  }, []);

  useEffect(() => {
    if (!aan) return;
    let ontvangen = false;
    // Komt er na twee seconden nog niets binnen? Dan heeft dit toestel geen (werkende) sensor
    const controle = setTimeout(() => {
      if (!ontvangen) {
        setAan(false);
        setFout("Dit toestel geeft geen kompasgegevens door.");
      }
    }, 2000);
    const verwerk = (e: OrientatieEvent) => {
      if (e.beta === null && e.gamma === null) return;
      ontvangen = true;
      // Kompasrichting: iPhone geeft hem direct; Android via een "absolute" oriëntatie
      let graden: number | null = null;
      if (typeof e.webkitCompassHeading === "number") graden = e.webkitCompassHeading;
      else if (e.absolute && e.alpha !== null) graden = 360 - e.alpha;
      callback.current({
        kop: graden === null ? null : (-graden * Math.PI) / 180,
        kantel: {
          // Rechtop in je hand is ongeveer 50 graden voorover
          x: begrens((((e.beta ?? 50) - 50) / 90) * 0.9, 0.45),
          z: begrens((-(e.gamma ?? 0) / 90) * 0.9, 0.45),
        },
      });
    };
    const absoluut = "ondeviceorientationabsolute" in window;
    const naam = absoluut ? "deviceorientationabsolute" : "deviceorientation";
    window.addEventListener(naam, verwerk as EventListener);
    return () => {
      clearTimeout(controle);
      window.removeEventListener(naam, verwerk as EventListener);
    };
  }, [aan]);

  /** Moet vanuit een tik worden aangeroepen (iPhone-regel) */
  const zetAan = useCallback(async () => {
    setFout("");
    const D = window.DeviceOrientationEvent as MetToestemming;
    try {
      // Alleen de iPhone/iPad vraagt echt om toestemming; Android geeft de sensor zo vrij
      if (isIos() && typeof D.requestPermission === "function") {
        const antwoord = await D.requestPermission();
        if (antwoord !== "granted") {
          setFout("Geen toestemming voor de bewegingssensor.");
          return;
        }
      }
      setAan(true);
    } catch {
      setFout("Je telefoon geeft de sensor niet vrij.");
    }
  }, []);

  return { beschikbaar, aan, zetAan, fout };
}
