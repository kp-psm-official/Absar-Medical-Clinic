"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type {
  DuoSequenceId,
  MusePortal,
  MuseReactionId,
  PatientReactionId,
} from "@/lib/muse-config";

export interface CharacterScreenCoords {
  kx: number;
  ky: number;
  px: number;
  py: number;
}

function makeEcgScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0b1e2e";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#163b57";
    ctx.lineWidth = 1;
    for (let x = 0; x < 256; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(8, 68);
    ctx.lineTo(68, 68);
    ctx.lineTo(88, 28);
    ctx.lineTo(108, 102);
    ctx.lineTo(128, 52);
    ctx.lineTo(146, 68);
    ctx.lineTo(246, 68);
    ctx.stroke();
  }
  return new THREE.CanvasTexture(c);
}

function makeLaptopScreenTexture(title: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#e8f5ef";
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = "#15324b";
    ctx.fillRect(0, 0, 256, 32);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(title, 14, 22);
    ctx.fillStyle = "#087f5b";
    ctx.fillRect(16, 48, 110, 14);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(16, 74, 190, 10);
    ctx.fillRect(16, 94, 160, 10);
    ctx.fillStyle = "#10b981";
    ctx.fillRect(16, 120, 84, 20);
  }
  return new THREE.CanvasTexture(c);
}

function makePlushPearGeometry(scaleRadius = 1): THREE.LatheGeometry {
  // Smooth plump plush toy torso profile
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22 * scaleRadius, 0.03),
    new THREE.Vector2(0.28 * scaleRadius, 0.16),
    new THREE.Vector2(0.26 * scaleRadius, 0.34),
    new THREE.Vector2(0.20 * scaleRadius, 0.50),
    new THREE.Vector2(0.11 * scaleRadius, 0.56),
    new THREE.Vector2(0.0, 0.57),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        m.dispose();
      }
    }
  });
}

function buildCompactChairOrStool(
  kind: "swivel" | "stool" | "waiting" | "exam",
  seatMat: THREE.Material,
  frameMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  if (kind === "stool") {
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 28), seatMat);
    seat.position.y = 0.35;
    g.add(seat);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.31, 14), frameMat);
    stem.position.y = 0.175;
    g.add(stem);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.04, 20), frameMat);
    base.position.y = 0.02;
    g.add(base);
    return g;
  }

  if (kind === "swivel") {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.46), seatMat);
    seat.position.set(0, 0.35, 0);
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.08), seatMat);
    back.position.set(0, 0.62, -0.21);
    g.add(back);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.31, 14), frameMat);
    stem.position.y = 0.175;
    g.add(stem);
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.04, 5), frameMat);
    star.position.y = 0.02;
    g.add(star);
    return g;
  }

  const seatWidth = kind === "exam" ? 0.62 : 0.56;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(seatWidth, 0.09, 0.50), seatMat);
  seat.position.set(0, 0.35, -0.02);
  g.add(seat);
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(seatWidth - 0.02, kind === "exam" ? 0.60 : 0.52, 0.08),
    seatMat
  );
  back.position.set(0, kind === "exam" ? 0.68 : 0.64, -0.25);
  g.add(back);

  for (const [lx, lz] of [
    [-0.22, -0.23],
    [0.22, -0.23],
    [-0.22, 0.19],
    [0.22, 0.19],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.35, 12), frameMat);
    leg.position.set(lx, 0.175, lz);
    g.add(leg);
  }
  return g;
}

function DualCharacterFallbackSvg({
  portal,
  kochooReaction,
  pochooReaction,
}: {
  portal: MusePortal;
  kochooReaction: MuseReactionId;
  pochooReaction: PatientReactionId;
}) {
  const coatColor = portal === "reception" || portal === "billing" ? "#087F5B" : "#FFFFFF";
  return (
    <svg viewBox="0 0 280 180" className="w-full h-full select-none bg-transparent" aria-label="Kochoo and Pochoo">
      {/* Kochoo */}
      <g>
        <rect x="34" y="128" width="76" height="32" rx="8" fill="#15324B" />
        <rect x="42" y="80" width="58" height="58" rx="26" fill={coatColor} stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="71" cy="56" r="28" fill="#fde2cc" stroke="#e2b494" strokeWidth="1.5" />
        <path d="M47 40 C47 19 95 19 95 40 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <rect x="47" y="37" width="48" height="6" rx="2" fill="#f8fafc" stroke="#087F5B" strokeWidth="1.2" />
        <circle cx="61" cy="55" r="4.2" fill="#15324B" />
        <circle cx="81" cy="55" r="4.2" fill="#15324B" />
        <circle cx="62.5" cy="53.5" r="1.4" fill="#ffffff" />
        <circle cx="82.5" cy="53.5" r="1.4" fill="#ffffff" />
        <path d="M62 67 Q71 75 80 67" fill="none" stroke="#087F5B" strokeWidth="2.8" strokeLinecap="round" />
        {kochooReaction !== "idle" && <text x="102" y="30" fontSize="15" fill="#087F5B">★</text>}
      </g>
      {/* Pochoo */}
      <g>
        <rect x="172" y="90" width="58" height="58" rx="9" fill="#15324B" />
        <rect x="174" y="98" width="54" height="50" rx="24" fill="#bfdbfe" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="201" cy={pochooReaction === "waiting" ? "74" : "68"} r="26" fill="#fbd9bf" stroke="#ddb08f" strokeWidth="1.5" />
        <path d="M179 65 C181 48 221 48 223 65 Z" fill="#3f2e26" />
        <circle cx="192" cy={pochooReaction === "waiting" ? "74" : "67"} r="3.6" fill="#15324B" />
        <circle cx="210" cy={pochooReaction === "waiting" ? "74" : "67"} r="3.6" fill="#15324B" />
        <path d={pochooReaction === "waiting" ? "M195 85 Q201 84 207 85" : "M193 79 Q201 85 209 79"} fill="none" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function ClinicDual3DScene({
  portal,
  kochooReaction,
  pochooReaction,
  duoSequence,
  duoStartedAt,
  animated,
  viewportMode = false,
  coords,
  draggingTarget,
  onStartDragKochoo,
  onStartDragPochoo,
  onTapKochoo,
  onDoubleTapKochoo,
  onTapPochoo,
  onDoubleTapPochoo,
  onDoubleTapDuo,
}: {
  portal: MusePortal;
  kochooReaction: MuseReactionId;
  pochooReaction: PatientReactionId;
  duoSequence: DuoSequenceId | null;
  duoStartedAt: number;
  animated: boolean;
  viewportMode?: boolean;
  coords?: CharacterScreenCoords;
  draggingTarget?: "kochoo" | "pochoo" | "duo" | null;
  onStartDragKochoo?: (e: React.PointerEvent) => void;
  onStartDragPochoo?: (e: React.PointerEvent) => void;
  onTapKochoo: () => void;
  onDoubleTapKochoo?: () => void;
  onTapPochoo: () => void;
  onDoubleTapPochoo?: () => void;
  onDoubleTapDuo?: () => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const kochooHitRef = useRef<HTMLDivElement | null>(null);
  const pochooHitRef = useRef<HTMLDivElement | null>(null);
  const duoHitRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef({
    kochooReaction,
    pochooReaction,
    duoSequence,
    duoStartedAt,
    animated,
    viewportMode,
    coords,
    onTapKochoo,
    onDoubleTapKochoo,
    onTapPochoo,
    onDoubleTapPochoo,
    onDoubleTapDuo,
  });
  stateRef.current = {
    kochooReaction,
    pochooReaction,
    duoSequence,
    duoStartedAt,
    animated,
    viewportMode,
    coords,
    onTapKochoo,
    onDoubleTapKochoo,
    onTapPochoo,
    onDoubleTapPochoo,
    onDoubleTapDuo,
  };

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        premultipliedAlpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, stateRef.current.viewportMode ? 1.35 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.background = "transparent";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = null;

    // Narrow-FOV cinematic camera keeps both plush characters big and undistorted across screen
    const camera = new THREE.PerspectiveCamera(
      stateRef.current.viewportMode ? 22 : 30,
      1.6,
      0.1,
      40
    );
    if (stateRef.current.viewportMode) {
      camera.position.set(0, 1.0, 11.5);
      camera.lookAt(0, 0.72, 0);
    } else {
      camera.position.set(0, 1.38, 3.85);
      camera.lookAt(0, 0.72, 0);
    }

    // Soft Cinematic 3-Point Plush Lighting
    const hemi = new THREE.HemisphereLight(0xfffbeb, 0x334155, 1.12);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.4);
    keyLight.position.set(2.5, 4.6, 3.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.65);
    rimLight.position.set(-2.8, 2.2, -2.5);
    scene.add(rimLight);

    // Rich Velvet Plush Materials (MeshPhysicalMaterial with soft sheen)
    const skinKochoo = new THREE.MeshPhysicalMaterial({
      color: 0xfde2cc,
      roughness: 0.82,
      sheen: 0.55,
      sheenRoughness: 0.75,
      sheenColor: new THREE.Color(0xfff1e6),
    });
    const skinPochoo = new THREE.MeshPhysicalMaterial({
      color: 0xfbd8be,
      roughness: 0.84,
      sheen: 0.55,
      sheenRoughness: 0.75,
      sheenColor: new THREE.Color(0xfff1e6),
    });
    const whitePlush = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.78,
      sheen: 0.75,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xe8f5ef),
    });
    const topiTrimMat = new THREE.MeshPhysicalMaterial({
      color: 0xd1fae5,
      roughness: 0.6,
      metalness: 0.08,
      sheen: 0.6,
    });
    const amcGreenPlush = new THREE.MeshPhysicalMaterial({
      color: 0x087f5b,
      roughness: 0.75,
      sheen: 0.65,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0x6ee7b7),
    });
    const amcNavyMat = new THREE.MeshStandardMaterial({ color: 0x15324b, roughness: 0.58, metalness: 0.08 });
    const deskWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5, metalness: 0.05 });
    const examPadMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.68 });
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.85, transparent: true, opacity: 0.65 });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12 });
    const irisEmeraldMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.08, metalness: 0.15 });
    const irisNavyMat = new THREE.MeshStandardMaterial({ color: 0x15324b, roughness: 0.08, metalness: 0.15 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.05 });
    const mouthPinkMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.55 });
    const gloveMat = new THREE.MeshPhysicalMaterial({ color: 0x34d399, roughness: 0.5, sheen: 0.4 });
    const pochooSweaterMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      roughness: 0.82,
      sheen: 0.75,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xe0f2fe),
    });
    const pochooTrouserMat = new THREE.MeshPhysicalMaterial({ color: 0x475569, roughness: 0.82, sheen: 0.35 });
    const pochooHairMat = new THREE.MeshPhysicalMaterial({ color: 0x3b2a22, roughness: 0.78, sheen: 0.4 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.65 });
    const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.22 });

    function tagGroup(group: THREE.Object3D, who: "kochoo" | "pochoo") {
      group.userData.character = who;
      group.traverse((c) => {
        c.userData.character = who;
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
    }

    // ================= ANCHOR 1: KOCHOO + STAFF FURNITURE =================
    const kochooAnchor = new THREE.Group();
    scene.add(kochooAnchor);

    // Local transparent shadow catcher directly beneath Kochoo's chair & desk
    const kochooShadow = new THREE.Mesh(new THREE.CircleGeometry(1.05, 28), shadowPlaneMat);
    kochooShadow.rotation.x = -Math.PI / 2;
    kochooShadow.position.set(0, 0.002, 0.12);
    kochooShadow.receiveShadow = true;
    kochooAnchor.add(kochooShadow);

    const kochooFurniture = new THREE.Group();
    kochooAnchor.add(kochooFurniture);

    const kochooChairKind = portal === "lab" || portal === "pharmacy" ? "stool" : "swivel";
    const kochooChair = buildCompactChairOrStool(
      kochooChairKind,
      portal === "reception" ? amcGreenPlush : amcNavyMat,
      metalMat
    );
    kochooChair.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    kochooFurniture.add(kochooChair);

    // Role Furniture attached neatly to Kochoo's anchor
    if (portal === "reception" || portal === "billing" || portal === "reports" || portal === "admin" || portal === "dashboard" || portal === "welcome") {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.50, 0.36), amcNavyMat);
      desk.position.set(0.05, 0.25, 0.48);
      desk.castShadow = true;
      desk.receiveShadow = true;
      kochooFurniture.add(desk);

      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.055, 0.42), amcGreenPlush);
      deskTop.position.set(0.05, 0.52, 0.48);
      deskTop.castShadow = true;
      kochooFurniture.add(deskTop);

      const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.24), metalMat);
      lapBase.position.set(0.08, 0.56, 0.46);
      lapBase.rotation.y = -0.18;
      kochooFurniture.add(lapBase);

      const lapTex = makeLaptopScreenTexture(portal === "reception" ? "RECEPTION" : "AMC HMS");
      const lapScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.23, 0.02),
        [metalMat, metalMat, metalMat, metalMat, new THREE.MeshBasicMaterial({ map: lapTex }), metalMat]
      );
      lapScreen.position.set(0.10, 0.67, 0.56);
      lapScreen.rotation.y = -0.18;
      lapScreen.rotation.x = -0.28;
      kochooFurniture.add(lapScreen);
    }

    if (portal === "doctor") {
      const medDesk = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.50, 0.34), deskWhiteMat);
      medDesk.position.set(0.05, 0.25, 0.48);
      medDesk.castShadow = true;
      kochooFurniture.add(medDesk);

      const top = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.38), amcNavyMat);
      top.position.set(0.05, 0.52, 0.48);
      kochooFurniture.add(top);

      const chart = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.30), whitePlush);
      chart.position.set(0.12, 0.555, 0.46);
      chart.rotation.y = -0.1;
      kochooFurniture.add(chart);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.80, 14), metalMat);
      pole.position.set(0.62, 0.40, -0.16);
      pole.castShadow = true;
      kochooFurniture.add(pole);

      const ecgTex = makeEcgScreenTexture();
      const ecgMonitor = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.28, 0.07),
        [amcNavyMat, amcNavyMat, amcNavyMat, amcNavyMat, new THREE.MeshBasicMaterial({ map: ecgTex }), amcNavyMat]
      );
      ecgMonitor.position.set(0.62, 0.90, -0.14);
      ecgMonitor.castShadow = true;
      kochooFurniture.add(ecgMonitor);
    }

    if (portal === "lab") {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.50, 0.38), metalMat);
      bench.position.set(0.04, 0.25, 0.47);
      bench.castShadow = true;
      kochooFurniture.add(bench);

      const tubeColors = [0xef4444, 0x0ea5e9, 0x10b981];
      tubeColors.forEach((col, i) => {
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.028, 0.028, 0.16, 14),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 })
        );
        tube.position.set(-0.30 + i * 0.08, 0.59, 0.44);
        tube.castShadow = true;
        kochooFurniture.add(tube);
      });

      const analyzer = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.25, 0.22), whitePlush);
      analyzer.position.set(0.04, 0.63, 0.46);
      analyzer.castShadow = true;
      kochooFurniture.add(analyzer);

      const microBase = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.045, 0.20), amcNavyMat);
      microBase.position.set(0.36, 0.53, 0.44);
      kochooFurniture.add(microBase);

      const microTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.22, 16), amcGreenPlush);
      microTube.position.set(0.36, 0.67, 0.44);
      microTube.rotation.z = 0.22;
      kochooFurniture.add(microTube);
    }

    if (portal === "pharmacy") {
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.24, 0.20), whitePlush);
      cabinet.position.set(-0.48, 0.62, -0.36);
      cabinet.rotation.y = 0.32;
      cabinet.castShadow = true;
      kochooFurniture.add(cabinet);

      const boxColors = [0x087f5b, 0x0284c7, 0xf59e0b, 0xe11d48];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const item = new THREE.Mesh(
            col === 1
              ? new THREE.CylinderGeometry(0.055, 0.055, 0.18, 14)
              : new THREE.BoxGeometry(0.14, 0.16, 0.12),
            new THREE.MeshStandardMaterial({ color: boxColors[(row + col) % boxColors.length], roughness: 0.45 })
          );
          item.position.set(-0.62 + col * 0.19, 0.36 + row * 0.32, -0.28 + col * 0.05);
          item.rotation.y = 0.32;
          item.castShadow = true;
          kochooFurniture.add(item);
        }
      }

      const counter = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.50, 0.34), amcNavyMat);
      counter.position.set(0.05, 0.25, 0.47);
      counter.castShadow = true;
      kochooFurniture.add(counter);

      const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.05, 0.38), amcGreenPlush);
      counterTop.position.set(0.05, 0.52, 0.47);
      kochooFurniture.add(counterTop);

      const medBag = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.21, 0.12), amcGreenPlush);
      medBag.position.set(0.36, 0.63, 0.45);
      medBag.castShadow = true;
      kochooFurniture.add(medBag);
    }

    // ---- Character 1: KOCHOO (Plush Cute Staff Character + White Muslim Topi) ----
    const kochooGroup = new THREE.Group();
    kochooAnchor.add(kochooGroup);

    // Legs & Boots
    const kLeftLeg = new THREE.Group();
    kLeftLeg.position.set(-0.11, 0.41, 0.05);
    const kRightLeg = new THREE.Group();
    kRightLeg.position.set(0.11, 0.41, 0.05);
    for (const [legG] of [[kLeftLeg], [kRightLeg]]) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.19, 10, 16), amcNavyMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(0, 0, 0.10);
      legG.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.21, 10, 16), amcNavyMat);
      shin.position.set(0, -0.19, 0.21);
      legG.add(shin);
      const boot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), amcNavyMat);
      boot.scale.set(0.95, 0.65, 1.32);
      boot.position.set(0, -0.35, 0.25);
      legG.add(boot);
      kochooGroup.add(legG);
    }

    const kochooTorsoPivot = new THREE.Group();
    kochooTorsoPivot.position.set(0, 0.42, 0);
    kochooGroup.add(kochooTorsoPivot);

    const kCoatMat = portal === "reception" || portal === "billing" ? amcGreenPlush : whitePlush;
    const kochooBody = new THREE.Mesh(makePlushPearGeometry(1.04), kCoatMat);
    kochooTorsoPivot.add(kochooBody);

    const kBadge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.03), amcGreenPlush);
    kBadge.position.set(0.12, 0.34, 0.24);
    kochooTorsoPivot.add(kBadge);

    if (portal === "doctor") {
      const tube = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 12, 28, Math.PI * 1.15), amcNavyMat);
      tube.position.set(0, 0.48, 0.10);
      tube.rotation.x = 0.88;
      tube.rotation.z = Math.PI + 0.1;
      kochooTorsoPivot.add(tube);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.028, 20), metalMat);
      bell.rotation.x = Math.PI / 2;
      bell.position.set(0, 0.28, 0.26);
      kochooTorsoPivot.add(bell);
    }

    const kHandMat = portal === "lab" ? gloveMat : skinKochoo;
    const kochooLeftArm = new THREE.Group();
    kochooLeftArm.position.set(-0.27, 0.42, 0.03);
    const kArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.20, 10, 16), kCoatMat);
    kArmL.position.y = -0.13;
    kochooLeftArm.add(kArmL);
    const kHandL = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), kHandMat);
    kHandL.position.set(0, -0.26, 0.04);
    kochooLeftArm.add(kHandL);
    kochooTorsoPivot.add(kochooLeftArm);

    const kochooRightArm = new THREE.Group();
    kochooRightArm.position.set(0.27, 0.42, 0.03);
    const kArmR = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.20, 10, 16), kCoatMat);
    kArmR.position.y = -0.13;
    kochooRightArm.add(kArmR);
    const kHandR = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), kHandMat);
    kHandR.position.set(0, -0.26, 0.04);
    kochooRightArm.add(kHandR);

    const kochooThumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.06, 8, 12), kHandMat);
    kochooThumb.position.set(0.05, -0.21, 0.06);
    kochooThumb.visible = false;
    kochooRightArm.add(kochooThumb);
    kochooTorsoPivot.add(kochooRightArm);

    // KOCHOO Head + Big Sparkling Eyes + Traditional White Muslim Topi
    const kochooHeadGroup = new THREE.Group();
    kochooHeadGroup.position.set(0, 0.78, 0.01);
    kochooTorsoPivot.add(kochooHeadGroup);

    const kochooHead = new THREE.Mesh(new THREE.SphereGeometry(0.355, 32, 24), skinKochoo);
    kochooHead.scale.set(1.06, 0.96, 1.0);
    kochooHeadGroup.add(kochooHead);

    for (const sx of [-0.34, 0.34]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), skinKochoo);
      ear.position.set(sx, 0, 0);
      kochooHeadGroup.add(ear);
    }

    // Traditional White Muslim Topi (clearly visible & fitted snugly atop Kochoo's head)
    const topiGroup = new THREE.Group();
    topiGroup.position.set(0, 0.24, -0.01);
    const topiBand = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.308, 0.145, 32), whitePlush);
    topiGroup.add(topiBand);
    const topiDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.295, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      whitePlush
    );
    topiDome.position.y = 0.065;
    topiGroup.add(topiDome);
    const topiTrim = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.022, 12, 36), topiTrimMat);
    topiTrim.rotation.x = Math.PI / 2;
    topiTrim.position.y = -0.055;
    topiGroup.add(topiTrim);
    kochooHeadGroup.add(topiGroup);

    const kNose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), skinKochoo);
    kNose.position.set(0, -0.03, 0.355);
    kochooHeadGroup.add(kNose);

    for (const sx of [-0.18, 0.18]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), cheekMat);
      cheek.scale.set(1.3, 0.85, 0.5);
      cheek.position.set(sx, -0.07, 0.295);
      kochooHeadGroup.add(cheek);
    }

    const kochooEyelids: THREE.Mesh[] = [];
    for (const sx of [-0.125, 0.125]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.082, 22, 18), eyeWhiteMat);
      eyeW.position.set(sx, 0.045, 0.285);
      kochooHeadGroup.add(eyeW);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.054, 18, 16), irisEmeraldMat);
      iris.position.set(sx, 0.045, 0.324);
      kochooHeadGroup.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), pupilMat);
      pupil.position.set(sx, 0.045, 0.354);
      kochooHeadGroup.add(pupil);

      const glint1 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), eyeWhiteMat);
      glint1.position.set(sx + 0.018, 0.064, 0.376);
      kochooHeadGroup.add(glint1);

      const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), eyeWhiteMat);
      glint2.position.set(sx - 0.014, 0.03, 0.375);
      kochooHeadGroup.add(glint2);

      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        skinKochoo
      );
      lid.position.set(sx, 0.045, 0.289);
      lid.rotation.x = -0.3;
      lid.scale.y = 0.06;
      kochooHeadGroup.add(lid);
      kochooEyelids.push(lid);
    }

    if (portal === "lab") {
      const goggleMat = new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.3,
        roughness: 0.1,
      });
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      for (const sx of [-0.125, 0.125]) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.115, 0.02), goggleMat);
        lens.position.set(sx, 0.045, 0.365);
        kochooHeadGroup.add(lens);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.012, 8, 20), frameMat);
        rim.position.set(sx, 0.045, 0.370);
        kochooHeadGroup.add(rim);
      }
    }

    const kochooSmile = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.019, 10, 24, Math.PI),
      amcGreenPlush
    );
    kochooSmile.position.set(0, -0.105, 0.32);
    kochooSmile.rotation.z = Math.PI;
    kochooHeadGroup.add(kochooSmile);

    const kochooOpenMouth = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), mouthPinkMat);
    kochooOpenMouth.scale.set(1.0, 1.15, 0.5);
    kochooOpenMouth.position.set(0, -0.125, 0.33);
    kochooOpenMouth.visible = false;
    kochooHeadGroup.add(kochooOpenMouth);

    tagGroup(kochooAnchor, "kochoo");

    // ================= ANCHOR 2: POCHOO + WAITING / EXAM CHAIR =================
    const pochooAnchor = new THREE.Group();
    scene.add(pochooAnchor);

    const pochooShadow = new THREE.Mesh(new THREE.CircleGeometry(0.88, 28), shadowPlaneMat);
    pochooShadow.rotation.x = -Math.PI / 2;
    pochooShadow.position.set(0, 0.002, 0.05);
    pochooShadow.receiveShadow = true;
    pochooAnchor.add(pochooShadow);

    const pochooChairKind = portal === "doctor" ? "exam" : "waiting";
    const pochooChair = buildCompactChairOrStool(
      pochooChairKind,
      portal === "doctor" ? examPadMat : amcNavyMat,
      metalMat
    );
    pochooAnchor.add(pochooChair);

    // ---- Character 2: POCHOO (Plush Cute Patient Character) ----
    const pochooGroup = new THREE.Group();
    pochooAnchor.add(pochooGroup);

    const pLeftLeg = new THREE.Group();
    pLeftLeg.position.set(-0.11, 0.41, 0.04);
    const pRightLeg = new THREE.Group();
    pRightLeg.position.set(0.11, 0.41, 0.04);
    for (const [legG] of [[pLeftLeg], [pRightLeg]]) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.20, 10, 14), pochooTrouserMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(0, 0, 0.11);
      legG.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.22, 10, 14), pochooTrouserMat);
      shin.position.set(0, -0.19, 0.23);
      legG.add(shin);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.084, 14, 12), amcNavyMat);
      shoe.scale.set(0.95, 0.65, 1.3);
      shoe.position.set(0, -0.35, 0.27);
      legG.add(shoe);
      pochooGroup.add(legG);
    }

    const pochooTorsoPivot = new THREE.Group();
    pochooTorsoPivot.position.set(0, 0.42, -0.02);
    pochooGroup.add(pochooTorsoPivot);

    const pochooBody = new THREE.Mesh(makePlushPearGeometry(0.96), pochooSweaterMat);
    pochooTorsoPivot.add(pochooBody);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 10, 24), whitePlush);
    collar.rotation.x = Math.PI / 2 + 0.15;
    collar.position.set(0, 0.46, 0.02);
    pochooTorsoPivot.add(collar);

    const pochooLeftArm = new THREE.Group();
    pochooLeftArm.position.set(-0.24, 0.40, 0.02);
    const pArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.20, 10, 14), pochooSweaterMat);
    pArmL.position.y = -0.13;
    pochooLeftArm.add(pArmL);
    const pHandL = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), skinPochoo);
    pHandL.position.y = -0.26;
    pochooLeftArm.add(pHandL);
    pochooTorsoPivot.add(pochooLeftArm);

    const pochooRightArm = new THREE.Group();
    pochooRightArm.position.set(0.24, 0.40, 0.02);
    const pArmR = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.20, 10, 14), pochooSweaterMat);
    pArmR.position.y = -0.13;
    pochooRightArm.add(pArmR);
    const pHandR = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), skinPochoo);
    pHandR.position.y = -0.26;
    pochooRightArm.add(pHandR);
    pochooTorsoPivot.add(pochooRightArm);

    // POCHOO Plush Head + Fluffy Hair (NO topi)
    const pochooHeadGroup = new THREE.Group();
    pochooHeadGroup.position.set(0, 0.74, 0.02);
    pochooTorsoPivot.add(pochooHeadGroup);

    const pochooHead = new THREE.Mesh(new THREE.SphereGeometry(0.325, 32, 24), skinPochoo);
    pochooHead.scale.set(1.06, 0.96, 1.0);
    pochooHeadGroup.add(pochooHead);

    const pHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.335, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      pochooHairMat
    );
    pHair.rotation.x = -0.22;
    pochooHeadGroup.add(pHair);

    const pCurl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), pochooHairMat);
    pCurl.position.set(0, 0.33, 0.14);
    pochooHeadGroup.add(pCurl);

    for (const sx of [-0.31, 0.31]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.060, 14, 12), skinPochoo);
      ear.position.set(sx, 0, 0);
      pochooHeadGroup.add(ear);
    }

    const pNose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 12), skinPochoo);
    pNose.position.set(0, -0.025, 0.325);
    pochooHeadGroup.add(pNose);

    for (const sx of [-0.165, 0.165]) {
      const pCheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), cheekMat);
      pCheek.scale.set(1.25, 0.85, 0.5);
      pCheek.position.set(sx, -0.065, 0.27);
      pochooHeadGroup.add(pCheek);
    }

    const pochooEyelids: THREE.Mesh[] = [];
    for (const sx of [-0.11, 0.11]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.072, 20, 16), eyeWhiteMat);
      eyeW.position.set(sx, 0.035, 0.265);
      pochooHeadGroup.add(eyeW);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 14), irisNavyMat);
      iris.position.set(sx, 0.035, 0.302);
      pochooHeadGroup.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 10), pupilMat);
      pupil.position.set(sx, 0.035, 0.328);
      pochooHeadGroup.add(pupil);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), eyeWhiteMat);
      glint.position.set(sx + 0.015, 0.052, 0.346);
      pochooHeadGroup.add(glint);

      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        skinPochoo
      );
      lid.position.set(sx, 0.035, 0.269);
      lid.rotation.x = -0.15;
      lid.scale.y = 0.62;
      pochooHeadGroup.add(lid);
      pochooEyelids.push(lid);
    }

    const pochooMouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.015, 10, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 })
    );
    pochooMouth.position.set(0, -0.095, 0.295);
    pochooMouth.rotation.z = Math.PI;
    pochooMouth.scale.set(0.9, 0.45, 1);
    pochooHeadGroup.add(pochooMouth);

    const pochooOpenMouth = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), mouthPinkMat);
    pochooOpenMouth.scale.set(1.0, 1.2, 0.5);
    pochooOpenMouth.position.set(0, -0.105, 0.305);
    pochooOpenMouth.visible = false;
    pochooHeadGroup.add(pochooOpenMouth);

    tagGroup(pochooAnchor, "pochoo");

    // ================= 3D FLOATING SPARKLES POOL =================
    const sparkleGroup = new THREE.Group();
    scene.add(sparkleGroup);
    const sparkles: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const sm = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.062, 0),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0xf59e0b : 0xf472b6,
          roughness: 0.3,
          transparent: true,
          opacity: 0,
        })
      );
      sparkleGroup.add(sm);
      sparkles.push(sm);
    }

    // Embedded Welcome Screen Click & Double-Tap Support (when not using DOM hitboxes)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let embLastTap = 0;
    let embLastWho: "kochoo" | "pochoo" | "middle" = "kochoo";
    let embSingleTimer: ReturnType<typeof setTimeout> | null = null;

    function hitCharacter(ev: PointerEvent): "kochoo" | "pochoo" | null {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([kochooAnchor, pochooAnchor], true);
      if (hits.length === 0) return null;
      return (hits[0].object.userData.character as "kochoo" | "pochoo") || null;
    }

    function onEmbeddedPointerDown(ev: PointerEvent) {
      if (stateRef.current.viewportMode) return;
      const who = hitCharacter(ev) || "middle";
      const now = performance.now();
      if (now - embLastTap < 270 && embLastWho === who) {
        if (embSingleTimer) clearTimeout(embSingleTimer);
        embLastTap = 0;
        if (who === "kochoo") stateRef.current.onDoubleTapKochoo?.();
        else if (who === "pochoo") stateRef.current.onDoubleTapPochoo?.();
        else stateRef.current.onDoubleTapDuo?.();
        return;
      }
      embLastTap = now;
      embLastWho = who;
      if (embSingleTimer) clearTimeout(embSingleTimer);
      embSingleTimer = setTimeout(() => {
        if (who === "pochoo") stateRef.current.onTapPochoo();
        else stateRef.current.onTapKochoo();
      }, 250);
    }

    if (!stateRef.current.viewportMode) {
      renderer.domElement.style.pointerEvents = "auto";
      renderer.domElement.style.cursor = "pointer";
      renderer.domElement.addEventListener("pointerdown", onEmbeddedPointerDown);
    }

    function handleResize() {
      if (!container) return;
      const w = Math.max(160, container.clientWidth);
      const h = Math.max(120, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Helper: map viewport pixels -> world (x, y) on z=0 plane cleanly
    const zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const rayTemp = new THREE.Raycaster();
    const ndcTemp = new THREE.Vector2();
    const worldOut = new THREE.Vector3();

    function screenPxToWorldZ0(px: number, py: number, w: number, h: number): [number, number] {
      ndcTemp.x = (px / w) * 2 - 1;
      ndcTemp.y = -(py / h) * 2 + 1;
      rayTemp.setFromCamera(ndcTemp, camera);
      const hit = rayTemp.ray.intersectPlane(zPlane, worldOut);
      return hit ? [hit.x, hit.y - 0.65] : [0, 0];
    }

    const projVec = new THREE.Vector3();

    let rafId = 0;
    const startMs = performance.now();
    let sparkClock = -10;
    let sparkX = 0;
    let sparkY = 1.2;
    let prevKReact = stateRef.current.kochooReaction;
    let prevPReact = stateRef.current.pochooReaction;
    let prevSeq = stateRef.current.duoSequence;

    function animate(nowMs: number) {
      rafId = requestAnimationFrame(animate);
      const t = (nowMs - startMs) / 1000;
      const st = stateRef.current;

      // Place Kochoo & Pochoo Anchors either at live dragged viewport pixels or fixed embedded welcome spots
      if (st.viewportMode && container) {
        const w = Math.max(160, container.clientWidth);
        const h = Math.max(120, container.clientHeight);
        const c = st.coords || { kx: w - 310, ky: h - 135, px: w - 130, py: h - 135 };
        const [kwx, kwy] = screenPxToWorldZ0(c.kx, c.ky, w, h);
        const [pwx, pwy] = screenPxToWorldZ0(c.px, c.py, w, h);
        kochooAnchor.position.set(kwx, kwy, 0);
        pochooAnchor.position.set(pwx, pwy, 0.04);
      } else {
        kochooAnchor.position.set(-0.92, -0.05, 0);
        pochooAnchor.position.set(0.92, -0.05, 0.06);
      }

      // Compute relative direction between partners so glances/taps/chases work at ANY distance!
      const relX = pochooAnchor.position.x - kochooAnchor.position.x;
      const relY = pochooAnchor.position.y - kochooAnchor.position.y;
      const angleToPochoo = Math.atan2(relX, 1.4);
      const angleToKochoo = Math.atan2(-relX, 1.4);

      if (st.kochooReaction !== prevKReact && st.kochooReaction !== "idle") {
        sparkClock = t;
        sparkX = kochooAnchor.position.x;
        sparkY = kochooAnchor.position.y + 1.35;
      }
      if (st.pochooReaction !== prevPReact && st.pochooReaction !== "waiting") {
        sparkClock = t;
        sparkX = pochooAnchor.position.x;
        sparkY = pochooAnchor.position.y + 1.3;
      }
      if (st.duoSequence && st.duoSequence !== prevSeq) {
        sparkClock = t;
        sparkX = (kochooAnchor.position.x + pochooAnchor.position.x) * 0.5;
        sparkY = Math.max(kochooAnchor.position.y, pochooAnchor.position.y) + 1.35;
      }
      prevKReact = st.kochooReaction;
      prevPReact = st.pochooReaction;
      prevSeq = st.duoSequence;

      if (!st.animated) {
        renderer.render(scene, camera);
        return;
      }

      // Default baseline animations
      const kBreath = Math.sin(t * 2.5) * 0.018;
      kochooTorsoPivot.scale.y = 1 + kBreath;
      const pBreath = Math.sin(t * 1.7 + 1.2) * 0.014;
      pochooTorsoPivot.scale.y = 1 + pBreath;

      const kBlink = t % 3.5 > 3.34 ? 0.92 : 0.06;
      const pBlink = (t + 1.5) % 4.3 > 4.14 ? 0.94 : 0.62;

      // Default Target Values for KOCHOO
      let kOffsetX = 0;
      let kOffsetY = 0;
      let kRotY = 0.2;
      let kHeadX = Math.sin(t * 1.1) * 0.04;
      let kHeadY = Math.sin(t * 0.85) * 0.12;
      let kHeadZ = 0;
      let kLArmX = -0.58 + Math.sin(t * 7.5) * 0.14;
      let kRArmX = -0.58 - Math.sin(t * 7.5) * 0.14;
      let kRArmZ = 0.15;
      let kLArmZ = -0.15;
      let kLid = kBlink;
      let kMouthOpen = false;
      kochooThumb.visible = false;

      if (portal === "doctor") {
        kLArmX = -0.46 + Math.sin(t * 2.2) * 0.08;
        kRArmX = -0.62 + Math.sin(t * 2.4) * 0.14;
        kHeadY = angleToPochoo * 0.55 + Math.sin(t * 1.2) * 0.1;
      } else if (portal === "lab") {
        kHeadX = 0.14 + Math.sin(t * 1.5) * 0.08;
      } else if (portal === "pharmacy") {
        kHeadY = Math.sin(t * 1.2) * 0.28;
      }

      // Default Target Values for POCHOO (head lowered, tired, hands on knees, occasional glance)
      let pOffsetX = 0;
      let pOffsetY = 0;
      let pRotY = -0.22;
      let pTorsoX = 0.1;
      let pHeadX = 0.28;
      let pHeadY = t % 6.2 > 4.4 ? angleToKochoo * 0.65 : 0.02;
      let pHeadZ = 0;
      let pLArmX = -0.64;
      let pRArmX = -0.64;
      let pLArmZ = -0.14;
      let pRArmZ = 0.14;
      let pLid = pBlink;
      let pMouthOpen = false;
      let pMouthScaleY = 0.45;

      // Random natural autonomous idle glance between them
      if (!st.duoSequence && st.kochooReaction === "idle" && st.pochooReaction === "waiting") {
        if (t % 9.5 > 7.6) {
          kHeadY = angleToPochoo * 0.8;
        }
      }

      // ---- Apply Individual Reactions ----
      const kr = st.kochooReaction;
      if (kr === "wave") {
        kRArmX = -2.45;
        kRArmZ = -0.45 + Math.sin(t * 12) * 0.38;
      } else if (kr === "happy-dance" || kr === "celebrate") {
        kOffsetY = Math.abs(Math.sin(t * 8.5)) * 0.18;
        kRArmX = -2.1 + Math.sin(t * 10) * 0.38;
        kLArmX = -2.1 - Math.sin(t * 10) * 0.38;
        kHeadY = Math.sin(t * 9) * 0.25;
      } else if (kr === "laugh") {
        kHeadX = -0.2 + Math.sin(t * 16) * 0.07;
        kLid = 0.78;
        kMouthOpen = true;
      } else if (kr === "adjust-topi") {
        kRArmX = -2.75;
        kRArmZ = 0.34 + Math.sin(t * 8) * 0.08;
        kHeadY = -0.05;
      } else if (kr === "thumbs-up") {
        kochooThumb.visible = true;
        kRArmX = -1.35;
        kRArmZ = -0.1;
      } else if (kr === "surprised") {
        kHeadX = -0.16;
        kLid = 0.02;
        kMouthOpen = true;
        kRArmX = -1.3;
        kLArmX = -1.3;
      } else if (kr === "jump") {
        kOffsetY = Math.abs(Math.sin(t * 6.5)) * 0.32;
        kRArmX = -2.3;
        kLArmX = -2.3;
      } else if (kr === "spin") {
        kRotY = t * 7.5;
        kOffsetY = 0.08;
      }

      const pr = st.pochooReaction;
      if (pr !== "waiting") {
        pTorsoX = 0.0;
        pHeadX = -0.05;
        pHeadY = angleToKochoo * 0.4;
        pLid = 0.08;
        pMouthScaleY = 1.0;
        if (pr === "look-up-wave") {
          pRArmX = -2.25;
          pRArmZ = -0.35 + Math.sin(t * 11) * 0.28;
        } else if (pr === "surprised-hop") {
          pOffsetY = Math.abs(Math.sin(t * 8)) * 0.22;
          pLid = 0.02;
          pMouthOpen = true;
          pRArmX = -1.6;
          pLArmX = -1.6;
        } else if (pr === "funny-dance") {
          pOffsetY = Math.abs(Math.sin(t * 8.5)) * 0.16;
          pRArmX = -2.1 + Math.sin(t * 10) * 0.38;
          pLArmX = -2.1 - Math.sin(t * 10) * 0.38;
          pHeadZ = Math.sin(t * 9) * 0.16;
        } else if (pr === "confused") {
          pHeadZ = 0.24;
          pHeadY = angleToKochoo * 0.7;
          pLid = 0.22;
        } else if (pr === "shy-thanks") {
          pHeadX = 0.06 + Math.sin(t * 6) * 0.07;
          pLid = 0.65;
        }
      }

      // ---- COORDINATED 2-CHARACTER INTERACTION SEQUENCES ----
      if (st.duoSequence) {
        const sElapsed = Math.max(0, (Date.now() - st.duoStartedAt) / 1000);
        const seq = st.duoSequence;

        if (seq === "kochoo-wave-pochoo") {
          kRotY = angleToPochoo;
          kHeadY = 0.1;
          kRArmX = -2.4;
          kRArmZ = -0.4 + Math.sin(t * 12) * 0.38;
          pHeadX = 0.32;
          pLid = 0.72;
        } else if (seq === "pochoo-ignores") {
          kRotY = angleToPochoo;
          kRArmX = -2.2;
          kRArmZ = -0.25 + Math.sin(t * 9) * 0.2;
          pHeadX = 0.38;
          pHeadY = -angleToKochoo * 0.4;
          pLid = 0.82;
        } else if (seq === "tap-shoulder-surprise") {
          if (sElapsed < 1.3) {
            const p = Math.min(1, sElapsed / 0.9);
            kOffsetX = relX * 0.68 * p;
            kOffsetY = relY * 0.68 * p + Math.abs(Math.sin(t * 10)) * 0.08 * p;
            kRotY = angleToPochoo;
            kRArmX = -1.6 * p;
          } else {
            const back = Math.max(0, 1 - (sElapsed - 1.3) / 1.5);
            kOffsetX = relX * 0.5 * back;
            kHeadX = -0.15;
            kLid = 0.74;
            kMouthOpen = true;
            // Pochoo surprised hop!
            pOffsetY = Math.abs(Math.sin(t * 8)) * 0.24;
            pTorsoX = -0.04;
            pHeadX = -0.14;
            pLid = 0.02;
            pMouthOpen = true;
            pRArmX = -1.7;
            pLArmX = -1.7;
          }
        } else if (seq === "laugh-and-confused") {
          kHeadX = -0.2 + Math.sin(t * 15) * 0.07;
          kLid = 0.78;
          kMouthOpen = true;
          pHeadZ = 0.26;
          pHeadX = -0.02;
          pHeadY = angleToKochoo * 0.75;
          pLid = 0.18;
        } else if (seq === "copy-dance" || seq === "sync-dance" || seq === "playful-celebration") {
          const delay = seq === "copy-dance" ? 0.55 : 0;
          kOffsetY = Math.abs(Math.sin(t * 8.5)) * 0.18;
          kRArmX = -2.1 + Math.sin(t * 10) * 0.4;
          kLArmX = -2.1 - Math.sin(t * 10) * 0.4;
          kHeadZ = Math.sin(t * 6) * 0.12;

          if (sElapsed > delay) {
            pTorsoX = 0;
            pOffsetY = Math.abs(Math.sin((t - delay) * 8.5)) * 0.16;
            pRArmX = -2.1 + Math.sin((t - delay) * 10) * 0.4;
            pLArmX = -2.1 - Math.sin((t - delay) * 10) * 0.4;
            pHeadX = 0;
            pLid = 0.08;
            pMouthScaleY = 1.05;
          }
        } else if (seq === "playful-chase") {
          // Pochoo playfully jogs in a circle while Kochoo chases right behind!
          const orbit = sElapsed * 3.8;
          const chase = orbit - 0.85;
          pTorsoX = 0.14;
          pHeadX = -0.05;
          pLid = 0.1;
          pMouthOpen = true;
          pOffsetX = Math.cos(orbit) * 0.45;
          pOffsetY = Math.abs(Math.sin(t * 13)) * 0.16 + Math.sin(orbit) * 0.18;
          pRotY = -Math.sin(orbit) * 0.8;
          pRArmX = -1.6 + Math.sin(t * 14) * 0.65;
          pLArmX = -1.6 - Math.sin(t * 14) * 0.65;

          kOffsetX = relX * 0.45 + Math.cos(chase) * 0.45;
          kOffsetY = Math.abs(Math.sin(t * 13 + 0.5)) * 0.16 + Math.sin(chase) * 0.18;
          kRotY = angleToPochoo;
          kRArmX = -1.6 + Math.sin(t * 14) * 0.65;
          kLArmX = -1.6 - Math.sin(t * 14) * 0.65;
          kMouthOpen = true;
        } else if (seq === "busy-vs-attention") {
          kHeadX = 0.25;
          kLArmX = -0.8 + Math.sin(t * 15) * 0.18;
          kRArmX = -0.8 - Math.sin(t * 15) * 0.18;
          pTorsoX = 0.02;
          pHeadY = angleToKochoo * 0.8;
          pHeadX = -0.04;
          pLid = 0.1;
          pRArmX = -2.4;
          pRArmZ = -0.4 + Math.sin(t * 12) * 0.35;
        } else if (seq === "funny-face-laugh") {
          kHeadZ = Math.sin(t * 12) * 0.28;
          kHeadX = Math.cos(t * 9) * 0.16;
          kMouthOpen = true;
          pTorsoX = 0;
          pHeadX = -0.18 + Math.sin(t * 14) * 0.06;
          pLid = 0.78;
          pMouthOpen = true;
          pOffsetY = Math.abs(Math.sin(t * 10)) * 0.08;
        } else if (seq === "both-wave") {
          kRotY = 0;
          kRArmX = -2.45;
          kRArmZ = -0.45 + Math.sin(t * 11) * 0.35;
          pTorsoX = 0;
          pRotY = 0;
          pHeadX = -0.04;
          pLid = 0.1;
          pMouthScaleY = 1.05;
          pRArmX = -2.35;
          pRArmZ = -0.35 + Math.sin(t * 11) * 0.35;
        } else if (seq === "jump-imitate") {
          if (sElapsed < 1.5) {
            kOffsetY = Math.abs(Math.sin(t * 7)) * 0.32;
            kRArmX = -2.3;
            kLArmX = -2.3;
          } else {
            pTorsoX = 0;
            pHeadX = -0.08;
            pLid = 0.08;
            pOffsetY = Math.abs(Math.sin(t * 7)) * 0.30;
            pRArmX = -2.3;
            pLArmX = -2.3;
          }
        } else if (seq === "topi-surprise") {
          kRArmX = -2.75;
          kRArmZ = 0.35 + Math.sin(t * 8) * 0.08;
          pTorsoX = 0;
          pHeadX = -0.1;
          pHeadY = angleToKochoo * 0.75;
          pLid = 0.02;
          pMouthOpen = true;
        } else if (seq === "pochoo-surprises-kochoo") {
          pTorsoX = 0;
          pOffsetY = Math.abs(Math.sin(t * 9)) * 0.24;
          pRotY = t * 6.5;
          pHeadX = -0.05;
          pLid = 0.08;
          pRArmX = -2.3;
          pLArmX = -2.3;
          kOffsetY = Math.abs(Math.sin(t * 7)) * 0.14;
          kHeadX = -0.16;
          kLid = 0.02;
          kMouthOpen = true;
        }
      }

      // Smooth interpolation onto Kochoo
      kochooGroup.position.x += (kOffsetX - kochooGroup.position.x) * 0.16;
      kochooGroup.position.y += (kOffsetY - kochooGroup.position.y) * 0.2;
      kochooGroup.rotation.y += (kRotY - kochooGroup.rotation.y) * 0.16;
      kochooHeadGroup.rotation.x += (kHeadX - kochooHeadGroup.rotation.x) * 0.18;
      kochooHeadGroup.rotation.y += (kHeadY - kochooHeadGroup.rotation.y) * 0.18;
      kochooHeadGroup.rotation.z += (kHeadZ - kochooHeadGroup.rotation.z) * 0.18;
      kochooLeftArm.rotation.x += (kLArmX - kochooLeftArm.rotation.x) * 0.18;
      kochooLeftArm.rotation.z += (kLArmZ - kochooLeftArm.rotation.z) * 0.18;
      kochooRightArm.rotation.x += (kRArmX - kochooRightArm.rotation.x) * 0.2;
      kochooRightArm.rotation.z += (kRArmZ - kochooRightArm.rotation.z) * 0.2;
      for (const l of kochooEyelids) l.scale.y += (kLid - l.scale.y) * 0.3;
      kochooOpenMouth.visible = kMouthOpen;
      kochooSmile.visible = !kMouthOpen;

      // Smooth interpolation onto Pochoo
      pochooGroup.position.x += (pOffsetX - pochooGroup.position.x) * 0.15;
      pochooGroup.position.y += (pOffsetY - pochooGroup.position.y) * 0.18;
      pochooGroup.rotation.y += (pRotY - pochooGroup.rotation.y) * 0.15;
      pochooTorsoPivot.rotation.x += (pTorsoX - pochooTorsoPivot.rotation.x) * 0.12;
      pochooHeadGroup.rotation.x += (pHeadX - pochooHeadGroup.rotation.x) * 0.13;
      pochooHeadGroup.rotation.y += (pHeadY - pochooHeadGroup.rotation.y) * 0.13;
      pochooHeadGroup.rotation.z += (pHeadZ - pochooHeadGroup.rotation.z) * 0.13;
      pochooLeftArm.rotation.x += (pLArmX - pochooLeftArm.rotation.x) * 0.15;
      pochooLeftArm.rotation.z += (pLArmZ - pochooLeftArm.rotation.z) * 0.15;
      pochooRightArm.rotation.x += (pRArmX - pochooRightArm.rotation.x) * 0.15;
      pochooRightArm.rotation.z += (pRArmZ - pochooRightArm.rotation.z) * 0.15;
      pochooMouth.scale.y += (pMouthScaleY - pochooMouth.scale.y) * 0.16;
      for (const l of pochooEyelids) l.scale.y += (pLid - l.scale.y) * 0.22;
      pochooOpenMouth.visible = pMouthOpen;
      pochooMouth.visible = !pMouthOpen;

      // Sparkles burst
      const sparkAge = t - sparkClock;
      sparkles.forEach((sm, idx) => {
        const mat = sm.material as THREE.MeshStandardMaterial;
        if (sparkAge >= 0 && sparkAge < 1.35) {
          const ang = (idx / sparkles.length) * Math.PI * 2 + t * 2.5;
          sm.position.set(
            sparkX + Math.cos(ang) * 0.42,
            sparkY + sparkAge * 0.55 + Math.sin(idx) * 0.14,
            0.3 + Math.sin(ang) * 0.2
          );
          sm.rotation.y = t * 4.5;
          mat.opacity = Math.max(0, 1 - sparkAge / 1.35);
        } else {
          mat.opacity = 0;
        }
      });

      renderer.render(scene, camera);

      // Update floating projected DOM hitboxes directly via refs (zero React re-renders)
      if (st.viewportMode && container) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (kochooHitRef.current) {
          projVec.set(
            kochooAnchor.position.x + kochooGroup.position.x,
            kochooAnchor.position.y + kochooGroup.position.y + 0.72,
            0
          ).project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          kochooHitRef.current.style.transform = `translate3d(${Math.round(sx - 68)}px, ${Math.round(sy - 82)}px, 0)`;
        }
        if (pochooHitRef.current) {
          projVec.set(
            pochooAnchor.position.x + pochooGroup.position.x,
            pochooAnchor.position.y + pochooGroup.position.y + 0.72,
            0
          ).project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          pochooHitRef.current.style.transform = `translate3d(${Math.round(sx - 64)}px, ${Math.round(sy - 80)}px, 0)`;
        }
        if (duoHitRef.current && st.coords) {
          const dist = Math.hypot(st.coords.kx - st.coords.px, st.coords.ky - st.coords.py);
          if (dist < 320) {
            const mx = (st.coords.kx + st.coords.px) * 0.5;
            const my = (st.coords.ky + st.coords.py) * 0.5;
            duoHitRef.current.style.display = "block";
            duoHitRef.current.style.transform = `translate3d(${Math.round(mx - 24)}px, ${Math.round(my - 48)}px, 0)`;
          } else {
            duoHitRef.current.style.display = "none";
          }
        }
      }
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (embSingleTimer) clearTimeout(embSingleTimer);
      renderer.domElement.removeEventListener("pointerdown", onEmbeddedPointerDown);
      disposeObject3D(scene);
      renderer.dispose();
    };
  }, [portal]);

  if (webglFailed) {
    return (
      <DualCharacterFallbackSvg
        portal={portal}
        kochooReaction={kochooReaction}
        pochooReaction={pochooReaction}
      />
    );
  }

  return (
    <div className="relative w-full h-full bg-transparent">
      <div ref={hostRef} className="w-full h-full bg-transparent pointer-events-none" />

      {viewportMode && (
        <>
          {/* Kochoo Interactive Drag + Single-Tap + Double-Tap Hitbox */}
          <div
            ref={kochooHitRef}
            onPointerDown={onStartDragKochoo}
            title="Kochoo — Drag anywhere, tap to interact, or double-tap for special action!"
            className={`fixed top-0 left-0 w-[136px] h-[164px] pointer-events-auto touch-none select-none rounded-2xl transition-shadow ${
              draggingTarget === "kochoo" || draggingTarget === "duo"
                ? "cursor-grabbing ring-2 ring-emerald-400/80 bg-emerald-100/15"
                : "cursor-grab hover:bg-emerald-50/10"
            }`}
          />
          {/* Pochoo Interactive Drag + Single-Tap + Double-Tap Hitbox */}
          <div
            ref={pochooHitRef}
            onPointerDown={onStartDragPochoo}
            title="Pochoo — Drag anywhere, tap to interact, or double-tap to surprise Kochoo!"
            className={`fixed top-0 left-0 w-[128px] h-[160px] pointer-events-auto touch-none select-none rounded-2xl transition-shadow ${
              draggingTarget === "pochoo" || draggingTarget === "duo"
                ? "cursor-grabbing ring-2 ring-sky-400/80 bg-sky-100/15"
                : "cursor-grab hover:bg-sky-50/10"
            }`}
          />
          {/* Middle Duo Zone for Double-Click Special Duo Animation */}
          <div
            ref={duoHitRef}
            onDoubleClick={onDoubleTapDuo}
            title="Double-tap between Kochoo & Pochoo for a Duo Dance!"
            className="fixed top-0 left-0 w-[48px] h-[96px] pointer-events-auto cursor-pointer rounded-xl hover:bg-amber-200/10"
          />
        </>
      )}
    </div>
  );
}
