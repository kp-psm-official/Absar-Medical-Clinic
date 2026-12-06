"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  ANIMATION_BY_ID,
  ANIMATIONS_INVENTORY,
  type CharacterPose,
  type EyeExpr,
  type HeldProp,
  type MouthExpr,
} from "@/lib/kochoo-pochoo-animations";
import type { MusePortal } from "@/lib/muse-config";

export interface DragWorldOffsets {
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
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22 * scaleRadius, 0.03),
    new THREE.Vector2(0.29 * scaleRadius, 0.16),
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

function buildChairOrStool(
  kind: "swivel" | "stool" | "waiting" | "exam",
  seatMat: THREE.Material,
  frameMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  if (kind === "stool") {
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.075, 28), seatMat);
    seat.position.y = 0.35;
    g.add(seat);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.31, 14), frameMat);
    stem.position.y = 0.175;
    g.add(stem);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 20), frameMat);
    base.position.y = 0.02;
    g.add(base);
    return g;
  }

  if (kind === "swivel") {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.08, 0.44), seatMat);
    seat.position.set(0, 0.35, 0);
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.08), seatMat);
    back.position.set(0, 0.60, -0.20);
    g.add(back);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.31, 14), frameMat);
    stem.position.y = 0.175;
    g.add(stem);
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 5), frameMat);
    star.position.y = 0.02;
    g.add(star);
    return g;
  }

  const w = kind === "exam" ? 0.60 : 0.54;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.085, 0.48), seatMat);
  seat.position.set(0, 0.35, -0.02);
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, kind === "exam" ? 0.58 : 0.50, 0.08), seatMat);
  back.position.set(0, kind === "exam" ? 0.66 : 0.62, -0.24);
  g.add(back);

  for (const [lx, lz] of [
    [-0.21, -0.22],
    [0.21, -0.22],
    [-0.21, 0.18],
    [0.21, 0.18],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.35, 12), frameMat);
    leg.position.set(lx, 0.175, lz);
    g.add(leg);
  }
  return g;
}

function DualFallbackSvg({ portal, animName }: { portal: MusePortal; animName: string }) {
  const coatColor = portal === "reception" || portal === "billing" ? "#087F5B" : "#FFFFFF";
  return (
    <svg viewBox="0 0 560 190" className="w-full h-full select-none bg-transparent" aria-label={`Kochoo and Pochoo — ${animName}`}>
      {/* Work Base (Left) */}
      <g>
        <rect x="42" y="132" width="110" height="36" rx="8" fill="#15324B" />
        <rect x="64" y="84" width="60" height="58" rx="26" fill={coatColor} stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="94" cy="58" r="28" fill="#fde2cc" stroke="#e2b494" strokeWidth="1.5" />
        <path d="M70 42 C70 21 118 21 118 42 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <rect x="70" y="39" width="48" height="6" rx="2" fill="#f8fafc" stroke="#087F5B" strokeWidth="1.2" />
        <circle cx="84" cy="57" r="4.2" fill="#15324B" />
        <circle cx="104" cy="57" r="4.2" fill="#15324B" />
        <path d="M85 69 Q94 76 103 69" fill="none" stroke="#087F5B" strokeWidth="2.8" strokeLinecap="round" />

        <rect x="195" y="92" width="58" height="58" rx="9" fill="#15324B" />
        <rect x="197" y="100" width="54" height="50" rx="24" fill="#93c5fd" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="224" cy="76" r="25" fill="#fbd8be" stroke="#ddb08f" strokeWidth="1.5" />
        <path d="M202 67 C204 50 244 50 246 67 Z" fill="#3b2a22" />
        <circle cx="215" cy="76" r="3.5" fill="#15324B" />
        <circle cx="233" cy="76" r="3.5" fill="#15324B" />
      </g>

      {/* Fun Base Platform (Right) */}
      <g>
        <ellipse cx="425" cy="156" rx="95" ry="18" fill="#E8F5EF" stroke="#087F5B" strokeWidth="2" />
        <circle cx="465" cy="128" r="14" fill="#087F5B" />
        <text x="459" y="133" fontSize="14" fill="#ffffff" fontWeight="bold">★</text>
      </g>
    </svg>
  );
}

export default function ClinicDual3DScene({
  portal,
  activeAnimId,
  animStartedAt,
  animated,
  dragOffsets,
  draggingTarget,
  onStartDragKochoo,
  onStartDragPochoo,
  onDoubleTapDuo,
}: {
  portal: MusePortal;
  activeAnimId: string;
  animStartedAt: number;
  animated: boolean;
  dragOffsets: DragWorldOffsets;
  draggingTarget: "kochoo" | "pochoo" | "duo" | null;
  onStartDragKochoo: (e: React.PointerEvent) => void;
  onStartDragPochoo: (e: React.PointerEvent) => void;
  onDoubleTapDuo: () => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const kochooHitRef = useRef<HTMLDivElement | null>(null);
  const pochooHitRef = useRef<HTMLDivElement | null>(null);
  const duoHitRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef({
    activeAnimId,
    animStartedAt,
    animated,
    dragOffsets,
  });
  stateRef.current = {
    activeAnimId,
    animStartedAt,
    animated,
    dragOffsets,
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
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

    // Horizontal wide camera framing BOTH Work Base (left) and Fun Base (right) clearly
    const camera = new THREE.PerspectiveCamera(28, 3.6, 0.1, 35);
    camera.position.set(0.05, 1.48, 5.45);
    camera.lookAt(0.05, 0.68, 0.05);

    const hemi = new THREE.HemisphereLight(0xfffbeb, 0x334155, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.4);
    keyLight.position.set(2.4, 4.8, 3.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -3.8;
    keyLight.shadow.camera.right = 3.8;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -2.6;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.62);
    rimLight.position.set(-3.0, 2.2, -2.2);
    scene.add(rimLight);

    // Transparent floor shadow catcher across Work Base + Fun Base
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.22 });
    const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 3.6), shadowMat);
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    // Shared Velvet Plush PBR Materials
    const skinKochoo = new THREE.MeshPhysicalMaterial({
      color: 0xfde2cc,
      roughness: 0.82,
      sheen: 0.55,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0xfff1e6),
    });
    const skinPochoo = new THREE.MeshPhysicalMaterial({
      color: 0xfad8be,
      roughness: 0.84,
      sheen: 0.55,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0xfff1e6),
    });
    const whitePlush = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.76,
      sheen: 0.75,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0xe8f5ef),
    });
    const topiTrimMat = new THREE.MeshPhysicalMaterial({ color: 0xd1fae5, roughness: 0.55, metalness: 0.1, sheen: 0.6 });
    const amcGreenPlush = new THREE.MeshPhysicalMaterial({
      color: 0x087f5b,
      roughness: 0.74,
      sheen: 0.65,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0x6ee7b7),
    });
    const amcNavyMat = new THREE.MeshStandardMaterial({ color: 0x15324b, roughness: 0.56, metalness: 0.08 });
    const deskWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48, metalness: 0.05 });
    const examPadMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.66 });
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.85, transparent: true, opacity: 0.65 });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12 });
    const irisEmeraldMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.08, metalness: 0.15 });
    const irisNavyMat = new THREE.MeshStandardMaterial({ color: 0x15324b, roughness: 0.08, metalness: 0.15 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.05 });
    const mouthPinkMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.52 });
    const browMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
    const gloveMat = new THREE.MeshPhysicalMaterial({ color: 0x34d399, roughness: 0.48, sheen: 0.4 });
    const pochooSweaterMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      roughness: 0.82,
      sheen: 0.75,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color(0xe0f2fe),
    });
    const pochooTrouserMat = new THREE.MeshPhysicalMaterial({ color: 0x475569, roughness: 0.82 });
    const pochooHairMat = new THREE.MeshPhysicalMaterial({ color: 0x3b2a22, roughness: 0.78 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.65 });
    const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });

    // ================= AREA A: WORK BASE FURNITURE (Left Side, x = -2.2 .. -0.2) =================
    const workBase = new THREE.Group();
    scene.add(workBase);

    const KOCHOO_HOME_X = -1.60;
    const POCHOO_HOME_X = -0.52;

    const kChairKind = portal === "lab" || portal === "pharmacy" ? "stool" : "swivel";
    const kochooChair = buildChairOrStool(
      kChairKind,
      portal === "reception" ? amcGreenPlush : amcNavyMat,
      metalMat
    );
    kochooChair.position.set(KOCHOO_HOME_X, 0, -0.02);
    workBase.add(kochooChair);

    const pChairKind = portal === "doctor" ? "exam" : "waiting";
    const pochooChair = buildChairOrStool(
      pChairKind,
      portal === "doctor" ? examPadMat : amcNavyMat,
      metalMat
    );
    pochooChair.position.set(POCHOO_HOME_X, 0, 0.04);
    pochooChair.rotation.y = -0.22;
    workBase.add(pochooChair);

    // Role Furniture at Work Base
    if (portal === "reception" || portal === "billing" || portal === "reports" || portal === "admin" || portal === "dashboard" || portal === "welcome") {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.48, 0.34), amcNavyMat);
      desk.position.set(KOCHOO_HOME_X + 0.04, 0.24, 0.46);
      workBase.add(desk);

      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 0.40), amcGreenPlush);
      deskTop.position.set(KOCHOO_HOME_X + 0.04, 0.50, 0.46);
      workBase.add(deskTop);

      const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.025, 0.22), metalMat);
      lapBase.position.set(KOCHOO_HOME_X + 0.06, 0.54, 0.44);
      lapBase.rotation.y = -0.15;
      workBase.add(lapBase);

      const lapTex = makeLaptopScreenTexture(portal === "reception" ? "RECEPTION" : "AMC HMS");
      const lapScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.22, 0.02),
        [metalMat, metalMat, metalMat, metalMat, new THREE.MeshBasicMaterial({ map: lapTex }), metalMat]
      );
      lapScreen.position.set(KOCHOO_HOME_X + 0.08, 0.64, 0.54);
      lapScreen.rotation.y = -0.15;
      lapScreen.rotation.x = -0.26;
      workBase.add(lapScreen);
    }

    if (portal === "doctor") {
      const medDesk = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.48, 0.34), deskWhiteMat);
      medDesk.position.set(KOCHOO_HOME_X + 0.04, 0.24, 0.46);
      workBase.add(medDesk);

      const top = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.05, 0.38), amcNavyMat);
      top.position.set(KOCHOO_HOME_X + 0.04, 0.50, 0.46);
      workBase.add(top);

      const chart = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.30), whitePlush);
      chart.position.set(KOCHOO_HOME_X + 0.12, 0.535, 0.44);
      workBase.add(chart);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.78, 14), metalMat);
      pole.position.set(-1.02, 0.39, -0.28);
      workBase.add(pole);

      const ecgTex = makeEcgScreenTexture();
      const ecgMon = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.27, 0.07),
        [amcNavyMat, amcNavyMat, amcNavyMat, amcNavyMat, new THREE.MeshBasicMaterial({ map: ecgTex }), amcNavyMat]
      );
      ecgMon.position.set(-1.02, 0.88, -0.26);
      workBase.add(ecgMon);
    }

    if (portal === "lab") {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.48, 0.36), metalMat);
      bench.position.set(KOCHOO_HOME_X + 0.04, 0.24, 0.46);
      workBase.add(bench);

      [0xef4444, 0x0ea5e9, 0x10b981].forEach((col, i) => {
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.026, 0.026, 0.15, 12),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 })
        );
        tube.position.set(KOCHOO_HOME_X - 0.30 + i * 0.075, 0.56, 0.43);
        workBase.add(tube);
      });

      const analyzer = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.22), whitePlush);
      analyzer.position.set(KOCHOO_HOME_X + 0.04, 0.60, 0.45);
      workBase.add(analyzer);

      const microBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.20), amcNavyMat);
      microBase.position.set(KOCHOO_HOME_X + 0.34, 0.505, 0.43);
      workBase.add(microBase);

      const microTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.21, 14), amcGreenPlush);
      microTube.position.set(KOCHOO_HOME_X + 0.34, 0.635, 0.43);
      microTube.rotation.z = 0.22;
      workBase.add(microTube);
    }

    if (portal === "pharmacy") {
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.22, 0.20), whitePlush);
      cabinet.position.set(KOCHOO_HOME_X - 0.50, 0.61, -0.36);
      cabinet.rotation.y = 0.32;
      workBase.add(cabinet);

      const boxCols = [0x087f5b, 0x0284c7, 0xf59e0b, 0xe11d48];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const item = new THREE.Mesh(
            c === 1 ? new THREE.CylinderGeometry(0.052, 0.052, 0.17, 14) : new THREE.BoxGeometry(0.13, 0.15, 0.11),
            new THREE.MeshStandardMaterial({ color: boxCols[(r + c) % boxCols.length], roughness: 0.45 })
          );
          item.position.set(KOCHOO_HOME_X - 0.64 + c * 0.19, 0.35 + r * 0.31, -0.28 + c * 0.05);
          item.rotation.y = 0.32;
          workBase.add(item);
        }
      }

      const counter = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.48, 0.34), amcNavyMat);
      counter.position.set(KOCHOO_HOME_X + 0.04, 0.24, 0.46);
      workBase.add(counter);

      const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 0.38), amcGreenPlush);
      counterTop.position.set(KOCHOO_HOME_X + 0.04, 0.50, 0.46);
      workBase.add(counterTop);
    }

    workBase.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    // ================= AREA B: FUN BASE PLATFORM & PROPS (Right Side, x = +1.15) =================
    const funBase = new THREE.Group();
    funBase.position.set(1.22, 0, 0);
    scene.add(funBase);

    const playPlatform = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.18, 0.045, 42),
      new THREE.MeshPhysicalMaterial({ color: 0xe8f5ef, roughness: 0.65, sheen: 0.4 })
    );
    playPlatform.position.y = 0.022;
    playPlatform.receiveShadow = true;
    funBase.add(playPlatform);

    const playTrim = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.022, 10, 48), amcGreenPlush);
    playTrim.rotation.x = Math.PI / 2;
    playTrim.position.y = 0.042;
    funBase.add(playTrim);

    // Cute bouncy foam star-ball prop
    const starBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 20, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.4, sheen: 0.6 })
    );
    starBall.position.set(0.65, 0.18, 0.42);
    starBall.castShadow = true;
    funBase.add(starBall);

    // Playful Hide-and-Seek Pillar Prop
    const hidePropGroup = new THREE.Group();
    hidePropGroup.position.set(-0.35, 0.04, -0.18);
    const hidePost = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.92, 24), amcGreenPlush);
    hidePost.position.y = 0.46;
    hidePost.castShadow = true;
    hidePropGroup.add(hidePost);
    const hideStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), amberMat);
    hideStar.position.y = 1.06;
    hideStar.castShadow = true;
    hidePropGroup.add(hideStar);
    funBase.add(hidePropGroup);

    // ================= CHARACTER 1: PLUSH KOCHOO (+ White Muslim Topi + Handheld Props) =================
    const kochooGroup = new THREE.Group();
    kochooGroup.position.set(KOCHOO_HOME_X, 0, 0);
    scene.add(kochooGroup);

    const kLegL = new THREE.Group();
    kLegL.position.set(-0.11, 0.40, 0.04);
    const kLegR = new THREE.Group();
    kLegR.position.set(0.11, 0.40, 0.04);
    const kLegs = [kLegL, kLegR];
    for (const lg of kLegs) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.19, 10, 16), amcNavyMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(0, 0, 0.10);
      lg.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.21, 10, 16), amcNavyMat);
      shin.position.set(0, -0.19, 0.21);
      lg.add(shin);
      const boot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), amcNavyMat);
      boot.scale.set(0.95, 0.65, 1.32);
      boot.position.set(0, -0.35, 0.25);
      lg.add(boot);
      kochooGroup.add(lg);
    }

    const kochooTorso = new THREE.Group();
    kochooTorso.position.set(0, 0.41, 0);
    kochooGroup.add(kochooTorso);

    const kCoatMat = portal === "reception" || portal === "billing" ? amcGreenPlush : whitePlush;
    kochooTorso.add(new THREE.Mesh(makePlushPearGeometry(1.04), kCoatMat));

    const kBadge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.03), amcGreenPlush);
    kBadge.position.set(0.12, 0.34, 0.24);
    kochooTorso.add(kBadge);

    if (portal === "doctor") {
      const tube = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 12, 28, Math.PI * 1.15), amcNavyMat);
      tube.position.set(0, 0.48, 0.10);
      tube.rotation.x = 0.88;
      tube.rotation.z = Math.PI + 0.1;
      kochooTorso.add(tube);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.028, 20), metalMat);
      bell.rotation.x = Math.PI / 2;
      bell.position.set(0, 0.28, 0.26);
      kochooTorso.add(bell);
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
    kochooTorso.add(kochooLeftArm);

    const kochooRightArm = new THREE.Group();
    kochooRightArm.position.set(0.27, 0.42, 0.03);
    const kArmR = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.20, 10, 16), kCoatMat);
    kArmR.position.y = -0.13;
    kochooRightArm.add(kArmR);
    const kHandR = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), kHandMat);
    kHandR.position.set(0, -0.26, 0.04);
    kochooRightArm.add(kHandR);

    const kThumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.06, 8, 12), kHandMat);
    kThumb.position.set(0.05, -0.21, 0.06);
    kThumb.visible = false;
    kochooRightArm.add(kThumb);

    // Handheld 3D Role Props attached to Kochoo's Hands!
    const propMap: Record<Exclude<HeldProp, "none">, THREE.Object3D> = {
      clipboard: (() => {
        const g = new THREE.Group();
        g.position.set(-0.04, -0.28, 0.12);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.02), whitePlush);
        g.add(board);
        const clip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.03), amcGreenPlush);
        clip.position.y = 0.11;
        g.add(clip);
        return g;
      })(),
      pen: (() => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.18, 10), amcNavyMat);
        m.position.set(0, -0.28, 0.12);
        m.rotation.x = 0.8;
        return m;
      })(),
      phone: (() => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.04), amcNavyMat);
        m.position.set(-0.02, -0.28, 0.08);
        return m;
      })(),
      stethoscope: (() => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 18), metalMat);
        m.rotation.x = Math.PI / 2;
        m.position.set(0, -0.30, 0.12);
        return m;
      })(),
      tablet: (() => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.02), amcNavyMat);
        m.position.set(-0.05, -0.28, 0.12);
        return m;
      })(),
      testTube: (() => {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.16, 12),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2 })
        );
        m.position.set(0, -0.28, 0.11);
        return m;
      })(),
      medBox1: (() => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.10), amcGreenPlush);
        m.position.set(0, -0.29, 0.12);
        return m;
      })(),
      medBoxes2: (() => {
        const g = new THREE.Group();
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.09), amcGreenPlush);
        b1.position.set(-0.04, -0.29, 0.12);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.09), amberMat);
        b2.position.set(0.09, -0.27, 0.13);
        g.add(b1, b2);
        return g;
      })(),
      medBag: (() => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.20, 0.11), amcGreenPlush);
        m.position.set(0, -0.30, 0.14);
        return m;
      })(),
    };
    for (const pObj of Object.values(propMap)) {
      pObj.visible = false;
      kochooRightArm.add(pObj);
    }
    kochooTorso.add(kochooRightArm);

    // KOCHOO Head + Plush Sculpted Cheeks + Big Sparkling Eyes + White Muslim Topi
    const kochooHead = new THREE.Group();
    kochooHead.position.set(0, 0.78, 0.01);
    kochooTorso.add(kochooHead);

    const kHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.355, 32, 24), skinKochoo);
    kHeadMesh.scale.set(1.06, 0.96, 1.0);
    kochooHead.add(kHeadMesh);

    for (const sx of [-0.34, 0.34]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), skinKochoo);
      ear.position.set(sx, 0, 0);
      kochooHead.add(ear);
    }

    const topiGroup = new THREE.Group();
    topiGroup.position.set(0, 0.24, -0.01);
    topiGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.308, 0.145, 32), whitePlush));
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
    kochooHead.add(topiGroup);

    const kNose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), skinKochoo);
    kNose.position.set(0, -0.03, 0.355);
    kochooHead.add(kNose);

    for (const sx of [-0.18, 0.18]) {
      const ch = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), cheekMat);
      ch.scale.set(1.3, 0.85, 0.5);
      ch.position.set(sx, -0.07, 0.295);
      kochooHead.add(ch);
    }

    const kochooEyelids: THREE.Mesh[] = [];
    const kochooBrows: THREE.Mesh[] = [];
    for (const sx of [-0.125, 0.125]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.082, 22, 18), eyeWhiteMat);
      eyeW.position.set(sx, 0.045, 0.285);
      kochooHead.add(eyeW);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.054, 18, 16), irisEmeraldMat);
      iris.position.set(sx, 0.045, 0.324);
      kochooHead.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), pupilMat);
      pupil.position.set(sx, 0.045, 0.354);
      kochooHead.add(pupil);

      const gl1 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), eyeWhiteMat);
      gl1.position.set(sx + 0.018, 0.064, 0.376);
      kochooHead.add(gl1);

      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        skinKochoo
      );
      lid.position.set(sx, 0.045, 0.289);
      lid.rotation.x = -0.3;
      lid.scale.y = 0.06;
      kochooHead.add(lid);
      kochooEyelids.push(lid);

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.075, 6, 8), browMat);
      brow.rotation.z = Math.PI / 2;
      brow.position.set(sx, 0.155, 0.315);
      kochooHead.add(brow);
      kochooBrows.push(brow);
    }

    if (portal === "lab") {
      const gogMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.3, roughness: 0.1 });
      const frMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      for (const sx of [-0.125, 0.125]) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.115, 0.02), gogMat);
        lens.position.set(sx, 0.045, 0.365);
        kochooHead.add(lens);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.012, 8, 20), frMat);
        rim.position.set(sx, 0.045, 0.370);
        kochooHead.add(rim);
      }
    }

    const kochooSmile = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.019, 10, 24, Math.PI), amcGreenPlush);
    kochooSmile.position.set(0, -0.105, 0.32);
    kochooSmile.rotation.z = Math.PI;
    kochooHead.add(kochooSmile);

    const kochooOpenMouth = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), mouthPinkMat);
    kochooOpenMouth.scale.set(1.0, 1.15, 0.5);
    kochooOpenMouth.position.set(0, -0.125, 0.33);
    kochooOpenMouth.visible = false;
    kochooHead.add(kochooOpenMouth);

    kochooGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    // ================= CHARACTER 2: PLUSH POCHOO =================
    const pochooGroup = new THREE.Group();
    pochooGroup.position.set(POCHOO_HOME_X, 0, 0.04);
    scene.add(pochooGroup);

    const pLegL = new THREE.Group();
    pLegL.position.set(-0.11, 0.40, 0.04);
    const pLegR = new THREE.Group();
    pLegR.position.set(0.11, 0.40, 0.04);
    const pLegs = [pLegL, pLegR];
    for (const lg of pLegs) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.20, 10, 14), pochooTrouserMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(0, 0, 0.11);
      lg.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.22, 10, 14), pochooTrouserMat);
      shin.position.set(0, -0.19, 0.23);
      lg.add(shin);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.084, 14, 12), amcNavyMat);
      shoe.scale.set(0.95, 0.65, 1.3);
      shoe.position.set(0, -0.35, 0.27);
      lg.add(shoe);
      pochooGroup.add(lg);
    }

    const pochooTorso = new THREE.Group();
    pochooTorso.position.set(0, 0.41, -0.02);
    pochooGroup.add(pochooTorso);

    pochooTorso.add(new THREE.Mesh(makePlushPearGeometry(0.96), pochooSweaterMat));

    const pCollar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 10, 24), whitePlush);
    pCollar.rotation.x = Math.PI / 2 + 0.15;
    pCollar.position.set(0, 0.46, 0.02);
    pochooTorso.add(pCollar);

    const pochooLeftArm = new THREE.Group();
    pochooLeftArm.position.set(-0.24, 0.40, 0.02);
    const pArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.20, 10, 14), pochooSweaterMat);
    pArmL.position.y = -0.13;
    pochooLeftArm.add(pArmL);
    const pHandL = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), skinPochoo);
    pHandL.position.y = -0.26;
    pochooLeftArm.add(pHandL);
    pochooTorso.add(pochooLeftArm);

    const pochooRightArm = new THREE.Group();
    pochooRightArm.position.set(0.24, 0.40, 0.02);
    const pArmR = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.20, 10, 14), pochooSweaterMat);
    pArmR.position.y = -0.13;
    pochooRightArm.add(pArmR);
    const pHandR = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), skinPochoo);
    pHandR.position.y = -0.26;
    pochooRightArm.add(pHandR);
    pochooTorso.add(pochooRightArm);

    const pochooHead = new THREE.Group();
    pochooHead.position.set(0, 0.74, 0.02);
    pochooTorso.add(pochooHead);

    const pHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.325, 32, 24), skinPochoo);
    pHeadMesh.scale.set(1.06, 0.96, 1.0);
    pochooHead.add(pHeadMesh);

    const pHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.335, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      pochooHairMat
    );
    pHair.rotation.x = -0.22;
    pochooHead.add(pHair);

    const pCurl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), pochooHairMat);
    pCurl.position.set(0, 0.33, 0.14);
    pochooHead.add(pCurl);

    for (const sx of [-0.31, 0.31]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.060, 14, 12), skinPochoo);
      ear.position.set(sx, 0, 0);
      pochooHead.add(ear);
    }

    const pNose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 12), skinPochoo);
    pNose.position.set(0, -0.025, 0.325);
    pochooHead.add(pNose);

    for (const sx of [-0.165, 0.165]) {
      const ch = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), cheekMat);
      ch.scale.set(1.25, 0.85, 0.5);
      ch.position.set(sx, -0.065, 0.27);
      pochooHead.add(ch);
    }

    const pochooEyelids: THREE.Mesh[] = [];
    for (const sx of [-0.11, 0.11]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.072, 20, 16), eyeWhiteMat);
      eyeW.position.set(sx, 0.035, 0.265);
      pochooHead.add(eyeW);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 14), irisNavyMat);
      iris.position.set(sx, 0.035, 0.302);
      pochooHead.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 10), pupilMat);
      pupil.position.set(sx, 0.035, 0.328);
      pochooHead.add(pupil);

      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), eyeWhiteMat);
      gl.position.set(sx + 0.015, 0.052, 0.346);
      pochooHead.add(gl);

      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        skinPochoo
      );
      lid.position.set(sx, 0.035, 0.269);
      lid.rotation.x = -0.15;
      lid.scale.y = 0.62;
      pochooHead.add(lid);
      pochooEyelids.push(lid);
    }

    const pochooMouth = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.015, 10, 20, Math.PI), browMat);
    pochooMouth.position.set(0, -0.095, 0.295);
    pochooMouth.rotation.z = Math.PI;
    pochooMouth.scale.set(0.9, 0.45, 1);
    pochooHead.add(pochooMouth);

    const pochooOpenMouth = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), mouthPinkMat);
    pochooOpenMouth.scale.set(1.0, 1.2, 0.5);
    pochooOpenMouth.position.set(0, -0.105, 0.305);
    pochooOpenMouth.visible = false;
    pochooHead.add(pochooOpenMouth);

    pochooGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    // Floating 3D Sparkles Pool
    const sparkles: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const sm = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.06, 0),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0xf59e0b : 0xf472b6,
          roughness: 0.3,
          transparent: true,
          opacity: 0,
        })
      );
      scene.add(sm);
      sparkles.push(sm);
    }

    function handleResize() {
      if (!container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(120, container.clientHeight);
      const aspect = w / h;
      camera.aspect = aspect;
      // Pull back gracefully on narrower phones so Work Base & Fun Base both stay completely framed
      camera.position.z = aspect < 1.8 ? 8.2 : aspect < 2.8 ? 6.6 : 5.3;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    function eyeTargetScale(expr: EyeExpr, t: number, defaultLid: number): number {
      if (expr === "sleepy") return 0.68;
      if (expr === "squint") return 0.78;
      if (expr === "wide") return 0.02;
      if (expr === "wink") return 0.85;
      if (expr === "confused") return 0.24;
      return t % 3.6 > 3.42 ? 0.94 : defaultLid;
    }

    function applyMouth(mExpr: MouthExpr, openMesh: THREE.Mesh, smileMesh: THREE.Mesh) {
      if (mExpr === "openLaugh" || mExpr === "surprisedO" || mExpr === "yawn") {
        openMesh.visible = true;
        smileMesh.visible = false;
        openMesh.scale.set(
          mExpr === "openLaugh" ? 1.2 : 0.9,
          mExpr === "yawn" ? 1.35 : 1.1,
          0.5
        );
      } else {
        openMesh.visible = false;
        smileMesh.visible = true;
        const sy = mExpr === "grin" ? 1.25 : mExpr === "funny" ? 0.65 : mExpr === "calm" ? 0.42 : 0.95;
        smileMesh.scale.set(1, sy, 1);
      }
    }

    function applyLegPose(legs: THREE.Group[], pose: CharacterPose, t: number) {
      const stride = pose.walkStride;
      const targetThighX = pose.seated ? 0 : -Math.PI / 2;
      legs.forEach((lg, idx) => {
        const swing = stride > 0 ? Math.sin(t * 11 * stride + idx * Math.PI) * 0.45 : 0;
        const thigh = lg.children[0] as THREE.Mesh;
        const shin = lg.children[1] as THREE.Mesh;
        lg.rotation.x += (swing - lg.rotation.x) * 0.22;
        if (pose.seated) {
          thigh.rotation.x += (Math.PI / 2 - thigh.rotation.x) * 0.2;
          thigh.position.z += (0.10 - thigh.position.z) * 0.2;
          shin.position.z += (0.21 - shin.position.z) * 0.2;
        } else {
          thigh.rotation.x += (0 - thigh.rotation.x) * 0.2;
          thigh.position.z += (0 - thigh.position.z) * 0.2;
          shin.position.z += (0 - shin.position.z) * 0.2;
        }
        void targetThighX;
      });
    }

    const projVec = new THREE.Vector3();
    let rafId = 0;
    const startMs = performance.now();

    function animate(nowMs: number) {
      rafId = requestAnimationFrame(animate);
      const t = (nowMs - startMs) / 1000;
      const st = stateRef.current;

      const anim = ANIMATION_BY_ID[st.activeAnimId] || ANIMATIONS_INVENTORY[0];
      const elapsedMs = Math.max(0, Date.now() - st.animStartedAt);
      const p = Math.min(1, elapsedMs / Math.max(400, anim.durationMs));
      const frame = anim.evaluate(p, t);

      if (!st.animated) {
        renderer.render(scene, camera);
        return;
      }

      const kp = frame.kochoo;
      const pp = frame.pochoo;
      const d = st.dragOffsets;

      // Toggle handheld prop cleanly
      for (const [k, obj] of Object.entries(propMap)) {
        obj.visible = k === frame.prop;
      }
      kThumb.visible = Boolean(kp.thumbUp);
      topiGroup.position.y += ((0.24 + (kp.topiLift || 0)) - topiGroup.position.y) * 0.22;

      // Hide prop emphasis in Fun Base
      starBall.position.y = 0.18 + Math.abs(Math.sin(t * 2.5)) * 0.05;
      hideStar.rotation.y = t * 1.4;
      if (frame.showHideProp) {
        hidePropGroup.scale.setScalar(1.06);
      } else {
        hidePropGroup.scale.setScalar(1.0);
      }

      // Smooth Pose Blending for KOCHOO
      kochooGroup.position.x += (KOCHOO_HOME_X + kp.x + d.kx - kochooGroup.position.x) * 0.18;
      kochooGroup.position.y += (kp.y + d.ky - kochooGroup.position.y) * 0.2;
      kochooGroup.position.z += (kp.z - kochooGroup.position.z) * 0.18;
      kochooGroup.rotation.y += (kp.rotY - kochooGroup.rotation.y) * 0.18;

      kochooTorso.rotation.x += (kp.torsoRotX - kochooTorso.rotation.x) * 0.18;
      kochooTorso.rotation.z += (kp.torsoRotZ - kochooTorso.rotation.z) * 0.18;
      kochooTorso.scale.y = 1 + Math.sin(t * 2.6) * 0.016;

      kochooHead.rotation.x += (kp.headRotX - kochooHead.rotation.x) * 0.2;
      kochooHead.rotation.y += (kp.headRotY - kochooHead.rotation.y) * 0.2;
      kochooHead.rotation.z += (kp.headRotZ - kochooHead.rotation.z) * 0.2;

      kochooLeftArm.rotation.x += (kp.leftArmX - kochooLeftArm.rotation.x) * 0.22;
      kochooLeftArm.rotation.z += (kp.leftArmZ - kochooLeftArm.rotation.z) * 0.22;
      kochooRightArm.rotation.x += (kp.rightArmX - kochooRightArm.rotation.x) * 0.22;
      kochooRightArm.rotation.z += (kp.rightArmZ - kochooRightArm.rotation.z) * 0.22;

      applyLegPose(kLegs, kp, t);

      const kLid = eyeTargetScale(kp.eye, t, 0.06);
      kochooEyelids.forEach((lid, i) => {
        const tgt = kp.eye === "wink" && i === 0 ? 0.06 : kLid;
        lid.scale.y += (tgt - lid.scale.y) * 0.3;
      });
      kochooBrows.forEach((b, i) => {
        b.rotation.z =
          Math.PI / 2 + (kp.eye === "confused" ? (i === 0 ? 0.25 : -0.25) : 0);
      });
      applyMouth(kp.mouth, kochooOpenMouth, kochooSmile);

      // Smooth Pose Blending for POCHOO
      pochooGroup.position.x += (POCHOO_HOME_X + pp.x + d.px - pochooGroup.position.x) * 0.16;
      pochooGroup.position.y += (pp.y + d.py - pochooGroup.position.y) * 0.2;
      pochooGroup.position.z += ((0.04 + pp.z) - pochooGroup.position.z) * 0.16;
      pochooGroup.rotation.y += (pp.rotY - pochooGroup.rotation.y) * 0.16;

      pochooTorso.rotation.x += (pp.torsoRotX - pochooTorso.rotation.x) * 0.16;
      pochooTorso.rotation.z += (pp.torsoRotZ - pochooTorso.rotation.z) * 0.16;
      pochooTorso.scale.y = 1 + Math.sin(t * 1.8 + 1.0) * 0.013;

      pochooHead.rotation.x += (pp.headRotX - pochooHead.rotation.x) * 0.18;
      pochooHead.rotation.y += (pp.headRotY - pochooHead.rotation.y) * 0.18;
      pochooHead.rotation.z += (pp.headRotZ - pochooHead.rotation.z) * 0.18;

      pochooLeftArm.rotation.x += (pp.leftArmX - pochooLeftArm.rotation.x) * 0.18;
      pochooLeftArm.rotation.z += (pp.leftArmZ - pochooLeftArm.rotation.z) * 0.18;
      pochooRightArm.rotation.x += (pp.rightArmX - pochooRightArm.rotation.x) * 0.18;
      pochooRightArm.rotation.z += (pp.rightArmZ - pochooRightArm.rotation.z) * 0.18;

      applyLegPose(pLegs, pp, t);

      const pLid = eyeTargetScale(pp.eye, t + 1.4, 0.58);
      pochooEyelids.forEach((lid, i) => {
        const tgt = pp.eye === "wink" && i === 0 ? 0.08 : pLid;
        lid.scale.y += (tgt - lid.scale.y) * 0.25;
      });
      applyMouth(pp.mouth, pochooOpenMouth, pochooMouth);

      // Sparkles when celebratory / heart action active
      sparkles.forEach((sm, idx) => {
        const mat = sm.material as THREE.MeshStandardMaterial;
        if (frame.sparkles !== "none") {
          const base =
            frame.sparkles === "pochoo"
              ? pochooGroup.position
              : frame.sparkles === "both" && idx % 2 === 1
                ? pochooGroup.position
                : kochooGroup.position;
          const ang = (idx / sparkles.length) * Math.PI * 2 + t * 2.8;
          sm.position.set(
            base.x + Math.cos(ang) * 0.42,
            base.y + 1.4 + Math.abs(Math.sin(t * 3 + idx)) * 0.35,
            base.z + Math.sin(ang) * 0.22
          );
          sm.rotation.y = t * 4;
          mat.opacity = 0.85;
        } else {
          mat.opacity = 0;
        }
      });

      renderer.render(scene, camera);

      // Update projected character hitboxes directly over 3D heads/torsos inside stage container
      if (container) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (kochooHitRef.current) {
          projVec.set(kochooGroup.position.x, kochooGroup.position.y + 0.72, kochooGroup.position.z).project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          kochooHitRef.current.style.transform = `translate3d(${Math.round(sx - 56)}px, ${Math.round(sy - 72)}px, 0)`;
        }
        if (pochooHitRef.current) {
          projVec.set(pochooGroup.position.x, pochooGroup.position.y + 0.70, pochooGroup.position.z).project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          pochooHitRef.current.style.transform = `translate3d(${Math.round(sx - 54)}px, ${Math.round(sy - 70)}px, 0)`;
        }
        if (duoHitRef.current) {
          projVec.set(
            (kochooGroup.position.x + pochooGroup.position.x) * 0.5,
            (kochooGroup.position.y + pochooGroup.position.y) * 0.5 + 0.65,
            0
          ).project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          duoHitRef.current.style.transform = `translate3d(${Math.round(sx - 24)}px, ${Math.round(sy - 46)}px, 0)`;
        }
      }
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      disposeObject3D(scene);
      renderer.dispose();
    };
  }, [portal]);

  const animDef = ANIMATION_BY_ID[activeAnimId] || ANIMATIONS_INVENTORY[0];

  if (webglFailed) {
    return <DualFallbackSvg portal={portal} animName={animDef.name} />;
  }

  return (
    <div className="relative w-full h-full bg-transparent overflow-visible">
      <div ref={hostRef} className="w-full h-full bg-transparent" />

      {/* Projected Drag + Single-Tap + Double-Tap Overlay Hitboxes */}
      <div
        ref={kochooHitRef}
        onPointerDown={onStartDragKochoo}
        title="Kochoo — Drag, click, or double-click!"
        className={`absolute top-0 left-0 w-[112px] h-[144px] pointer-events-auto touch-none select-none rounded-2xl transition-shadow ${
          draggingTarget === "kochoo" || draggingTarget === "duo"
            ? "cursor-grabbing ring-2 ring-emerald-400/80 bg-emerald-100/15"
            : "cursor-grab hover:bg-emerald-50/10"
        }`}
      />
      <div
        ref={pochooHitRef}
        onPointerDown={onStartDragPochoo}
        title="Pochoo — Drag, click, or double-click!"
        className={`absolute top-0 left-0 w-[108px] h-[140px] pointer-events-auto touch-none select-none rounded-2xl transition-shadow ${
          draggingTarget === "pochoo" || draggingTarget === "duo"
            ? "cursor-grabbing ring-2 ring-sky-400/80 bg-sky-100/15"
            : "cursor-grab hover:bg-sky-50/10"
        }`}
      />
      <div
        ref={duoHitRef}
        onDoubleClick={onDoubleTapDuo}
        title="Double-click between Kochoo & Pochoo for a Duo Sequence!"
        className="absolute top-0 left-0 w-[48px] h-[92px] pointer-events-auto cursor-pointer rounded-xl hover:bg-amber-200/10"
      />
    </div>
  );
}
