"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { tril } from "@/lib/app";

/**
 * Een echt 3D-kompas (Three.js), live in de browser getekend.
 * - Pak het vast en draai het rond (muis of vinger)
 * - Scroll en het kompas draait en kantelt mee; de naald wijst per stap een andere kant op
 * - De naald volgt je muis als je erboven beweegt
 */
export interface KompasBesturing {
  /** Scrollvoortgang 0–1 door het verhaal */
  voortgang: number;
  /** Hoek (radialen) waar de naald naartoe moet wijzen; null = volg de stap */
  naaldDoel: number | null;
  /** Minder beweging (instelling van het apparaat) */
  rustig: boolean;
  /** Kanteling van de telefoon (radialen), uit de bewegingssensor; null = geen sensor */
  kantel?: { x: number; z: number } | null;
  /** De naald draait rond, alsof het kompas zoekt (bijv. tijdens het berekenen) */
  zoeken?: boolean;
}

/** Zwevende lichtdeeltjes rond het kompas: maakt de scène levendiger */
function Stofjes({ aantal = 160 }: { aantal?: number }) {
  const ref = useRef<THREE.Points>(null);
  const [geometrie, textuur] = useMemo(() => {
    const posities = new Float32Array(aantal * 3);
    for (let i = 0; i < aantal; i++) {
      // Willekeurig in een dikke schil rond het kompas (vaste "willekeur", zodat het elke keer hetzelfde is)
      const t = (i * 2.399963) % (Math.PI * 2);
      const h = ((i * 0.618034) % 1) * 2 - 1;
      const r = 1.7 + ((i * 0.7548) % 1) * 1.8;
      const ring = Math.sqrt(1 - h * h);
      posities.set([Math.cos(t) * ring * r, h * r * 0.7, Math.sin(t) * ring * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(posities, 3));
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const verloop = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    verloop.addColorStop(0, "rgba(255,255,255,1)");
    verloop.addColorStop(0.35, "rgba(190,205,255,0.55)");
    verloop.addColorStop(1, "rgba(190,205,255,0)");
    ctx.fillStyle = verloop;
    ctx.fillRect(0, 0, 64, 64);
    return [g, new THREE.CanvasTexture(c)];
  }, [aantal]);
  useFrame((state) => {
    const p = ref.current;
    if (!p) return;
    p.rotation.y = state.clock.elapsedTime * 0.05;
    p.position.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.08;
  });
  return (
    <points ref={ref} geometry={geometrie}>
      <pointsMaterial
        map={textuur}
        size={0.09}
        sizeAttenuation
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        opacity={0.85}
      />
    </points>
  );
}

/** Naaldrichting per stap van het verhaal (radialen, 0 = noord) */
const STAP_HOEKEN = [0.35, -2.1, 2.5];

function Omgeving() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => {
      env.dispose();
      pmrem.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);
  return null;
}

/** Zachte schaduw onder het kompas (een radiaal verloop op een vlak) */
function Schaduw() {
  const textuur = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,0.55)");
    g.addColorStop(0.6, "rgba(0,0,0,0.18)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.32}>
      <planeGeometry args={[3.6, 3.6]} />
      <meshBasicMaterial map={textuur} transparent depthWrite={false} />
    </mesh>
  );
}

function Naald() {
  // Een ruitvormige naald: rode noordhelft, witte zuidhelft, met een beetje dikte
  const [noord, zuid] = useMemo(() => {
    const maak = (lengte: number) => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.lineTo(0.085, 0);
      s.lineTo(0, lengte);
      s.lineTo(-0.085, 0);
      s.closePath();
      return new THREE.ExtrudeGeometry(s, {
        depth: 0.03,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.01,
        bevelSegments: 2,
      });
    };
    return [maak(0.82), maak(0.82)];
  }, []);
  return (
    <group rotation-x={-Math.PI / 2}>
      <mesh geometry={noord} position-z={-0.015}>
        <meshStandardMaterial color="#ff3d1f" metalness={0.1} roughness={0.35} />
      </mesh>
      <mesh geometry={zuid} rotation-z={Math.PI} position-z={-0.015}>
        <meshStandardMaterial color="#eef0f6" metalness={0.15} roughness={0.4} />
      </mesh>
    </group>
  );
}

function Streepjes() {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    for (let i = 0; i < 60; i++) {
      const hoek = (i / 60) * Math.PI * 2;
      const lang = i % 5 === 0;
      const r = lang ? 0.88 : 0.91;
      d.position.set(Math.sin(hoek) * r, 0, -Math.cos(hoek) * r);
      d.rotation.set(0, -hoek, 0);
      d.scale.set(lang ? 1.6 : 1, 1, lang ? 2.2 : 1);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      m.setColorAt(i, new THREE.Color(i === 0 ? "#ff4d2e" : lang ? "#0b0d12" : "#7a8191"));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 60]} position-y={0.121}>
      <boxGeometry args={[0.012, 0.004, 0.05]} />
      <meshStandardMaterial roughness={0.6} />
    </instancedMesh>
  );
}

function Kompas({ besturing }: { besturing: React.RefObject<KompasBesturing> }) {
  const groep = useRef<THREE.Group>(null);
  const naald = useRef<THREE.Group>(null);
  const draai = useRef({ y: -0.4, snelheid: 0, slepen: false, vorigeX: 0, naaldHoek: 0, naaldSnelheid: 0 });
  const { gl, camera } = useThree();

  // Vastpakken en draaien (horizontaal slepen), met naloop
  useEffect(() => {
    const el = gl.domElement;
    const d = draai.current;
    const neer = (e: PointerEvent) => {
      tril(10);
      d.slepen = true;
      d.vorigeX = e.clientX;
      el.style.cursor = "grabbing";
    };
    const beweeg = (e: PointerEvent) => {
      if (!d.slepen) return;
      const dx = e.clientX - d.vorigeX;
      d.vorigeX = e.clientX;
      d.snelheid = dx * 0.012;
      d.y += d.snelheid;
    };
    const los = () => {
      d.slepen = false;
      el.style.cursor = "grab";
    };
    el.style.cursor = "grab";
    el.addEventListener("pointerdown", neer);
    window.addEventListener("pointermove", beweeg);
    window.addEventListener("pointerup", los);
    window.addEventListener("pointercancel", los);
    return () => {
      el.removeEventListener("pointerdown", neer);
      window.removeEventListener("pointermove", beweeg);
      window.removeEventListener("pointerup", los);
      window.removeEventListener("pointercancel", los);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const g = groep.current;
    const n = naald.current;
    const b = besturing.current;
    if (!g || !n || !b) return;
    const d = draai.current;
    const dt = Math.min(delta, 1 / 30);
    const p = b.rustig ? 0 : b.voortgang;

    // Naloop na het slepen, en een rustige draai als niemand iets doet
    if (!d.slepen) {
      d.snelheid *= Math.pow(0.04, dt);
      d.y += d.snelheid + (b.rustig ? 0 : dt * 0.12);
    }
    // Scrollen: het kompas draait een stuk en kantelt naar je toe
    g.rotation.y = d.y + p * Math.PI * 1.6;
    const k = b.kantel ?? { x: 0, z: 0 };
    g.rotation.x = THREE.MathUtils.lerp(
      g.rotation.x,
      0.15 + Math.sin(p * Math.PI) * 0.3 + k.x,
      1 - Math.pow(0.001, dt),
    );
    g.rotation.z = THREE.MathUtils.lerp(
      g.rotation.z,
      Math.sin(state.clock.elapsedTime * 0.6) * (b.rustig ? 0 : 0.04) + k.z,
      1 - Math.pow(0.001, dt),
    );
    g.position.y = Math.sin(state.clock.elapsedTime * 0.9) * (b.rustig ? 0 : 0.05);

    // Camera komt iets dichterbij in het midden van het verhaal
    // Smal en hoog tekenvlak (bijv. naast de tekst op een laptop)? Dan iets verder weg, zodat alles past
    const smal = Math.max(1, 0.85 / (state.size.width / state.size.height));
    const afstand = (5 - Math.sin(p * Math.PI) * 0.3) * smal;
    camera.position.lerp(new THREE.Vector3(0, afstand * 0.62, afstand * 0.79), 1 - Math.pow(0.002, dt));
    camera.lookAt(0, 0, 0);

    // De naald: veerend naar zijn doel (muis, of de hoek van de huidige stap), tegen de draai van het kompas in
    if (b.zoeken) {
      // Zoeken: de naald draait snel rond en schommelt
      d.naaldSnelheid = THREE.MathUtils.lerp(d.naaldSnelheid, 9 + Math.sin(state.clock.elapsedTime * 3) * 4, dt * 3);
      d.naaldHoek += d.naaldSnelheid * dt;
      n.rotation.y = -d.naaldHoek;
      return;
    }
    const stap = Math.min(STAP_HOEKEN.length - 1, Math.floor(p * STAP_HOEKEN.length));
    const doel = (b.naaldDoel ?? STAP_HOEKEN[stap]) - g.rotation.y;
    let verschil = doel - d.naaldHoek;
    verschil = Math.atan2(Math.sin(verschil), Math.cos(verschil));
    d.naaldSnelheid += verschil * dt * 28;
    d.naaldSnelheid *= Math.pow(0.015, dt);
    d.naaldHoek += d.naaldSnelheid * dt;
    n.rotation.y = -d.naaldHoek;
  });

  const metaal = (kleur: string, ruw = 0.2) => <meshStandardMaterial color={kleur} metalness={1} roughness={ruw} />;

  return (
    <group ref={groep} rotation-x={0.15}>
      {/* Behuizing */}
      <mesh position-y={-0.02}>
        <cylinderGeometry args={[1.16, 1.22, 0.24, 96]} />
        <meshStandardMaterial color="#1a2150" metalness={0.75} roughness={0.32} />
      </mesh>
      {/* Chromen rand */}
      <mesh rotation-x={Math.PI / 2} position-y={0.1}>
        <torusGeometry args={[1.12, 0.075, 32, 160]} />
        {metaal("#e6e9f2", 0.14)}
      </mesh>
      {/* Oogje om hem aan op te hangen */}
      <mesh position={[0, 0.02, -1.33]}>
        <torusGeometry args={[0.13, 0.04, 20, 48]} />
        {metaal("#e6e9f2", 0.16)}
      </mesh>
      {/* Wijzerplaat */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.118}>
        <circleGeometry args={[1.05, 96]} />
        <meshStandardMaterial color="#f6f7fb" roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position-y={0.121}>
        <torusGeometry args={[0.74, 0.006, 8, 120]} />
        <meshStandardMaterial color="#2541ff" />
      </mesh>
      <Streepjes />
      {/* Naald met dopje */}
      <group ref={naald} position-y={0.16}>
        <Naald />
      </group>
      <mesh position-y={0.19}>
        <sphereGeometry args={[0.075, 32, 16]} />
        {metaal("#2541ff", 0.25)}
      </mesh>
      {/* Glazen koepel */}
      <mesh position-y={0.11} scale={[1, 0.22, 1]}>
        <sphereGeometry args={[1.06, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.14}
          roughness={0.04}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.05}
          depthWrite={false}
        />
      </mesh>
      <Schaduw />
    </group>
  );
}

export default function Kompas3D({
  besturing,
  actief = true,
  stofjes = true,
}: {
  besturing: React.RefObject<KompasBesturing>;
  actief?: boolean;
  /** Zwevende lichtdeeltjes rond het kompas */
  stofjes?: boolean;
}) {
  return (
    <Canvas
      flat
      frameloop={actief ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 2.7, 3.5], fov: 34, near: 0.1, far: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y" }}
      aria-label="3D-kompas: sleep om te draaien"
      role="img"
    >
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 5, 2]} intensity={1.6} />
      <directionalLight position={[-4, 2, -3]} intensity={0.6} color="#9fb0ff" />
      <Omgeving />
      <Kompas besturing={besturing} />
      {stofjes && <Stofjes />}
    </Canvas>
  );
}
