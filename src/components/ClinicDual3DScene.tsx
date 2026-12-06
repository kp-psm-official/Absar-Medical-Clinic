"use client";

import { useEffect, useId, useRef, useState } from "react";
import * as THREE from "three";
import {
  ANIMATION_BY_ID,
  ANIMATIONS_INVENTORY,
  type CharacterPose,
  type EyeExpr,
  type HeldProp,
  type MouthExpr,
} from "@/lib/kochoo-pochoo-animations";
import {
  POCHOO_PHOTO_URL,
  STAFF_BY_PORTAL,
  STAFF_TEAM,
  type MusePortal,
} from "@/lib/muse-config";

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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft oatmeal/cream procedural wool-fleece texture for Kochoo's plush body.
 * Deterministic speckle grain gives a genuine cozy stuffed-toy look under studio lighting.
 */
function makePlushFleeceTexture(baseHex: string, speckDark: string, speckLight: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    let seed = 42197;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 4200; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = 0.6 + rand() * 1.4;
      ctx.fillStyle = rand() > 0.5 ? speckLight : speckDark;
      ctx.globalAlpha = 0.08 + rand() * 0.14;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNoiseBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 128, 128);
    let seed = 91823;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 2200; i++) {
      const v = Math.floor(95 + rand() * 80);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * 128, rand() * 128, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/** Smooth squircle rounded box geometry — great for plush bean heads & soft CRT visor shells without UV pinching */
function makeSquircleBoxGeometry(
  w: number,
  h: number,
  d: number,
  smoothness = 0.42,
  segments = 16
): THREE.BufferGeometry {
  const geom = new THREE.BoxGeometry(w, h, d, segments, segments, segments);
  const pos = geom.attributes.position;
  const v = new THREE.Vector3();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const hd = d * 0.5;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / hw;
    const ny = v.y / hh;
    const nz = v.z / hd;
    const x2 = nx * nx;
    const y2 = ny * ny;
    const z2 = nz * nz;
    // Map cube onto ellipsoid and blend smoothly for puffy squircle silhouette
    const sx = nx * Math.sqrt(Math.max(0, 1 - y2 * 0.5 - z2 * 0.5 + (y2 * z2) / 3));
    const sy = ny * Math.sqrt(Math.max(0, 1 - z2 * 0.5 - x2 * 0.5 + (z2 * x2) / 3));
    const sz = nz * Math.sqrt(Math.max(0, 1 - x2 * 0.5 - y2 * 0.5 + (x2 * y2) / 3));
    const bx = THREE.MathUtils.lerp(nx, sx, smoothness) * hw;
    const by = THREE.MathUtils.lerp(ny, sy, smoothness) * hh;
    const bz = THREE.MathUtils.lerp(nz, sz, smoothness) * hd;
    pos.setXYZ(i, bx, by, bz);
  }
  geom.computeVertexNormals();
  return geom;
}

function makeChubbyTorsoGeometry(scaleRadius = 1): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24 * scaleRadius, 0.03),
    new THREE.Vector2(0.31 * scaleRadius, 0.16),
    new THREE.Vector2(0.30 * scaleRadius, 0.34),
    new THREE.Vector2(0.25 * scaleRadius, 0.49),
    new THREE.Vector2(0.15 * scaleRadius, 0.55),
    new THREE.Vector2(0.0, 0.57),
  ];
  return new THREE.LatheGeometry(pts, 32);
}

/**
 * Contoured open-jacket lathe shell hugging the exact outer curve of makeChubbyTorsoGeometry
 * at scaleRadius * 1.08 with a front opening gap so there is zero Z-fighting against the inner shirt.
 */
function makeOpenJacketGeometry(scaleRadius = 1, halfFrontGapRad = 0.46): THREE.LatheGeometry {
  const r = scaleRadius * 1.09;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.275 * r, 0.04),
    new THREE.Vector2(0.315 * r, 0.16),
    new THREE.Vector2(0.305 * r, 0.34),
    new THREE.Vector2(0.255 * r, 0.48),
    new THREE.Vector2(0.185 * r, 0.52),
  ];
  return new THREE.LatheGeometry(pts, 32, halfFrontGapRad, Math.PI * 2 - halfFrontGapRad * 2);
}

function makeEmblemTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(64, 64, 34, 0.45, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(32, 64);
    ctx.lineTo(92, 64);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
        if (std.bumpMap) std.bumpMap.dispose();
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
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.075, 28), seatMat);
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
    const seat = new THREE.Mesh(makeSquircleBoxGeometry(0.54, 0.09, 0.46, 0.35, 8), seatMat);
    seat.position.set(0, 0.35, 0);
    g.add(seat);
    // Low back, set further behind: it must never rise up across a
    // character's chin or neck in the frame.
    const back = new THREE.Mesh(makeSquircleBoxGeometry(0.48, 0.30, 0.08, 0.35, 8), seatMat);
    back.position.set(0, 0.52, -0.30);
    g.add(back);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.31, 14), frameMat);
    stem.position.y = 0.175;
    g.add(stem);
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 5), frameMat);
    star.position.y = 0.02;
    g.add(star);
    return g;
  }

  const w = kind === "exam" ? 0.62 : 0.56;
  const seat = new THREE.Mesh(makeSquircleBoxGeometry(w, 0.09, 0.48, 0.35, 8), seatMat);
  seat.position.set(0, 0.35, -0.02);
  g.add(seat);
  // Low back, set further behind: it must never rise up across the
  // patient's chin or neck in the frame.
  const back = new THREE.Mesh(makeSquircleBoxGeometry(w - 0.02, kind === "exam" ? 0.34 : 0.30, 0.08, 0.35, 8), seatMat);
  back.position.set(0, kind === "exam" ? 0.53 : 0.50, -0.32);
  g.add(back);

  for (const [lx, lz] of [
    [-0.22, -0.22],
    [0.22, -0.22],
    [-0.22, 0.18],
    [0.22, 0.18],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.35, 12), frameMat);
    leg.position.set(lx, 0.175, lz);
    g.add(leg);
  }
  return g;
}

function DualFallbackSvg({ portal, animName }: { portal: MusePortal; animName: string }) {
  const clipId = useId();
  const staff = STAFF_TEAM[STAFF_BY_PORTAL[portal]];
  return (
    <svg viewBox="0 0 560 190" className="w-full h-full select-none bg-transparent" aria-label={`Kochoo and Pochoo — ${animName}`}>
      <defs>
        <clipPath id={`${clipId}-kochoo`}>
          <rect x="58" y="10" width="74" height="92" rx="14" />
        </clipPath>
        <clipPath id={`${clipId}-pochoo`}>
          <rect x="192" y="14" width="64" height="80" rx="14" />
        </clipPath>
      </defs>
      {/* Work Base (Left): the staff member on duty, Pochoo the patient beside them.
          Furniture sits BELOW the portraits now, never across a face or body. */}
      <g>
        <rect x="40" y="150" width="110" height="26" rx="8" fill="#15324B" />
        {/* Staff portrait on a navy photo card */}
        <rect x="54" y="6" width="82" height="100" rx="16" fill="#15324B" />
        <image href={staff.photoUrl} x="58" y="10" width="74" height="92" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId}-kochoo)`} />
        <rect x="58" y="10" width="74" height="92" rx="14" fill="none" stroke="#087F5B" strokeWidth="2" />
        <text x="95" y="122" fontSize="10" fill="#15324B" fontWeight="bold" textAnchor="middle">{staff.name} — {staff.title}</text>

        <rect x="195" y="140" width="58" height="30" rx="10" fill="#15324B" />
        {/* Pochoo: his illustrated portrait */}
        <image href={POCHOO_PHOTO_URL} x="192" y="14" width="64" height="80" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId}-pochoo)`} />
        <text x="224" y="122" fontSize="10" fill="#15324B" fontWeight="bold" textAnchor="middle">Pochoo — Patient</text>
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
  staffPhotoUrl,
  staffName,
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
  /** The staff portrait on duty right now (changes with portal and story step). */
  staffPhotoUrl: string;
  /** Name shown for the staff character (Kochoo, Receptionist, …). */
  staffName: string;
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
    staffPhotoUrl,
  });
  stateRef.current = {
    activeAnimId,
    animStartedAt,
    animated,
    dragOffsets,
    staffPhotoUrl,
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
    renderer.toneMappingExposure = 1.06;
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
    camera.position.set(0.05, 1.52, 5.45);
    camera.lookAt(0.05, 0.68, 0.05);

    // Warm studio 3-point lighting inspired by plush reference video
    const hemi = new THREE.HemisphereLight(0xfffbeb, 0x334155, 1.2);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.45);
    keyLight.position.set(-2.6, 4.6, 4.0);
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

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.45);
    fillLight.position.set(3.2, 2.2, 2.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.55);
    rimLight.position.set(0.4, 2.8, -3.2);
    scene.add(rimLight);

    // Transparent floor shadow catcher
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.22 });
    const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 3.8), shadowMat);
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    // Shared procedural plush fleece & knit bump textures
    const fleeceTex = makePlushFleeceTexture("#f4ecdd", "#dfd2ba", "#fffdf8");
    const fleeceBump = makeNoiseBumpTexture();

    const creamPlushMat = new THREE.MeshPhysicalMaterial({
      map: fleeceTex,
      bumpMap: fleeceBump,
      bumpScale: 0.012,
      color: 0xfbf6ec,
      roughness: 0.88,
      sheen: 0.9,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xffffff),
    });

    const kochooFaceMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbe5d2,
      roughness: 0.78,
      sheen: 0.45,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color(0xfff5ed),
    });

    const whiteTopiMat = new THREE.MeshPhysicalMaterial({
      bumpMap: fleeceBump,
      bumpScale: 0.008,
      color: 0xffffff,
      roughness: 0.74,
      sheen: 0.85,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xe8f5ef),
    });

    const whiteCoatMat = new THREE.MeshPhysicalMaterial({
      bumpMap: fleeceBump,
      bumpScale: 0.008,
      color: 0xf8fafc,
      roughness: 0.76,
      sheen: 0.75,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xe8f5ef),
    });

    const topiTrimMat = new THREE.MeshPhysicalMaterial({ color: 0x10b981, roughness: 0.55, sheen: 0.5 });

    const amcGreenPlush = new THREE.MeshPhysicalMaterial({
      bumpMap: fleeceBump,
      bumpScale: 0.01,
      color: 0x087f5b,
      roughness: 0.78,
      sheen: 0.75,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0x6ee7b7),
    });

    // (Pochoo's old robot-visor materials are gone: he is a human patient now —
    // warm skin, hair and an olive kurta, see the materials defined below.)

    // Kochoo (doctor): white kurta shirt under the open coat + white collar
    const shirtMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.75,
      sheen: 0.6,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xffffff),
    });
    const shirtCollarMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.7, sheen: 0.6 });

    // Pochoo (patient): warm light skin like the reference person, dark wavy
    // hair, trimmed beard, olive-green shirt, cream shalwar, brown shoes
    const pochooSkinMat = new THREE.MeshPhysicalMaterial({
      color: 0xeec096,
      roughness: 0.72,
      sheen: 0.45,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xfff1dd),
    });
    const pochooHairMat = new THREE.MeshPhysicalMaterial({ color: 0x2a211c, roughness: 0.88, sheen: 0.25 });
    // Trimmed beard + moustache (both men have one, Pochoo's is a touch fuller)
    const beardMat = new THREE.MeshStandardMaterial({ color: 0x241c18, roughness: 0.95 });
    // Kochoo's short dark hair, like the doctor in the reference photo
    const kochooHairMat = new THREE.MeshStandardMaterial({ color: 0x23201d, roughness: 0.9 });
    // Pochoo's big dark brown eyes (Kochoo's stay near-black)
    const pochooEyeMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.12, metalness: 0.08 });
    const eyebrowMat = new THREE.MeshStandardMaterial({ color: 0x3a2e2a, roughness: 0.6 });
    const kurtaMat = new THREE.MeshPhysicalMaterial({
      bumpMap: fleeceBump,
      bumpScale: 0.01,
      color: 0x8f9161,
      roughness: 0.80,
      sheen: 0.75,
      sheenRoughness: 0.60,
      sheenColor: new THREE.Color(0xe8e6c8),
    });
    const shoeBrownMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.5 });

    const amcNavyMat = new THREE.MeshStandardMaterial({ color: 0x15324b, roughness: 0.56, metalness: 0.08 });
    const deskWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48, metalness: 0.05 });
    const examPadMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.66 });
    const softCheekMat = new THREE.MeshStandardMaterial({
      color: 0xf4a29e,
      roughness: 0.9,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    });
    const buttonEyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.12, metalness: 0.08 });
    const eyeSpecMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const kSmileMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.55 });
    const mouthCoralMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.55 });
    const gloveMat = new THREE.MeshPhysicalMaterial({ color: 0x34d399, roughness: 0.48, sheen: 0.4 });
    const shoeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const shoeDarkMat = new THREE.MeshStandardMaterial({ color: 0x292f38, roughness: 0.48 });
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

    // Role Furniture at Work Base (kept compact in height so Kochoo's cute face & open coat stay unobstructed)
    if (portal === "reception" || portal === "billing" || portal === "reports" || portal === "admin" || portal === "dashboard" || portal === "welcome") {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.36, 0.30), amcNavyMat);
      desk.position.set(KOCHOO_HOME_X - 0.06, 0.18, 0.48);
      workBase.add(desk);

      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.045, 0.36), amcGreenPlush);
      deskTop.position.set(KOCHOO_HOME_X - 0.06, 0.38, 0.48);
      workBase.add(deskTop);

      const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.20), metalMat);
      lapBase.position.set(KOCHOO_HOME_X - 0.42, 0.4, 0.46);
      lapBase.rotation.y = 0.28;
      workBase.add(lapBase);

      const lapTex = makeLaptopScreenTexture(portal === "reception" ? "RECEPTION" : "AMC HMS");
      const lapScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.19, 0.018),
        [metalMat, metalMat, metalMat, metalMat, new THREE.MeshBasicMaterial({ map: lapTex }), metalMat]
      );
      lapScreen.position.set(KOCHOO_HOME_X - 0.42, 0.44, 0.54);
      lapScreen.rotation.y = 0.28;
      lapScreen.rotation.x = -0.24;
      workBase.add(lapScreen);
    }

    if (portal === "doctor") {
      const medDesk = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.36, 0.30), deskWhiteMat);
      medDesk.position.set(KOCHOO_HOME_X - 0.06, 0.18, 0.48);
      workBase.add(medDesk);

      const top = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.045, 0.36), amcNavyMat);
      top.position.set(KOCHOO_HOME_X - 0.06, 0.38, 0.48);
      workBase.add(top);

      const chart = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.26), whiteCoatMat);
      chart.position.set(KOCHOO_HOME_X - 0.24, 0.415, 0.46);
      chart.rotation.y = 0.2;
      workBase.add(chart);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, 0.78, 14), metalMat);
      pole.position.set(-1.04, 0.39, -0.30);
      workBase.add(pole);

      const ecgTex = makeEcgScreenTexture();
      const ecgMon = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.27, 0.07),
        [amcNavyMat, amcNavyMat, amcNavyMat, amcNavyMat, new THREE.MeshBasicMaterial({ map: ecgTex }), amcNavyMat]
      );
      ecgMon.position.set(-1.04, 0.88, -0.28);
      workBase.add(ecgMon);
    }

    if (portal === "lab") {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.36, 0.32), metalMat);
      bench.position.set(KOCHOO_HOME_X - 0.04, 0.18, 0.48);
      workBase.add(bench);

      [0xef4444, 0x0ea5e9, 0x10b981].forEach((col, i) => {
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.024, 0.14, 12),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 })
        );
        tube.position.set(KOCHOO_HOME_X - 0.38 + i * 0.07, 0.43, 0.45);
        workBase.add(tube);
      });

      const analyzer = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.20), whiteCoatMat);
      analyzer.position.set(KOCHOO_HOME_X - 0.08, 0.46, 0.46);
      workBase.add(analyzer);

      const microBase = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 0.18), amcNavyMat);
      microBase.position.set(KOCHOO_HOME_X + 0.28, 0.38, 0.45);
      workBase.add(microBase);

      const microTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.19, 14), amcGreenPlush);
      microTube.position.set(KOCHOO_HOME_X + 0.28, 0.49, 0.45);
      microTube.rotation.z = 0.22;
      workBase.add(microTube);
    }

    if (portal === "pharmacy") {
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.22, 0.20), whiteCoatMat);
      cabinet.position.set(KOCHOO_HOME_X - 0.50, 0.61, -0.38);
      cabinet.rotation.y = 0.32;
      workBase.add(cabinet);

      const boxCols = [0x087f5b, 0x0284c7, 0xf59e0b, 0xe11d48];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const item = new THREE.Mesh(
            c === 1 ? new THREE.CylinderGeometry(0.05, 0.05, 0.16, 14) : new THREE.BoxGeometry(0.13, 0.14, 0.11),
            new THREE.MeshStandardMaterial({ color: boxCols[(r + c) % boxCols.length], roughness: 0.45 })
          );
          item.position.set(KOCHOO_HOME_X - 0.64 + c * 0.19, 0.35 + r * 0.31, -0.30 + c * 0.05);
          item.rotation.y = 0.32;
          workBase.add(item);
        }
      }

      const counter = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.36, 0.30), amcNavyMat);
      counter.position.set(KOCHOO_HOME_X - 0.04, 0.18, 0.48);
      workBase.add(counter);

      const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.045, 0.36), amcGreenPlush);
      counterTop.position.set(KOCHOO_HOME_X - 0.04, 0.38, 0.48);
      workBase.add(counterTop);
    }

    workBase.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    // ================= AREA B: FUN BASE PLATFORM & PROPS (Right Side, x = +1.32) =================
    const funBase = new THREE.Group();
    funBase.position.set(1.32, 0, 0);
    scene.add(funBase);

    const playPlatform = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.12, 0.045, 42),
      new THREE.MeshPhysicalMaterial({ color: 0xe8f5ef, roughness: 0.65, sheen: 0.4 })
    );
    playPlatform.position.y = 0.022;
    playPlatform.receiveShadow = true;
    funBase.add(playPlatform);

    const playTrim = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.022, 10, 48), amcGreenPlush);
    playTrim.rotation.x = Math.PI / 2;
    playTrim.position.y = 0.042;
    funBase.add(playTrim);

    const starBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.135, 24, 18),
      new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.38, sheen: 0.6 })
    );
    starBall.position.set(0.68, 0.18, 0.38);
    starBall.castShadow = true;
    funBase.add(starBall);

    const hidePropGroup = new THREE.Group();
    hidePropGroup.position.set(-0.08, 0.04, -0.52);
    const hidePost = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.92, 24), amcGreenPlush);
    hidePost.position.y = 0.46;
    hidePost.castShadow = true;
    hidePropGroup.add(hidePost);
    const hideStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), amberMat);
    hideStar.position.y = 1.06;
    hideStar.castShadow = true;
    hidePropGroup.add(hideStar);
    funBase.add(hidePropGroup);

    // ================= CHARACTER 1: THE STAFF MEMBER'S HIDDEN ANIMATION RIG =================
    // The 3D body built below is only the rig (it moves with the pose
    // system). What the visitor sees is the staff member's illustrated
    // portrait, added as a photo card just below. The rig itself is hidden;
    // the portrait shows the outfit and the AMC logo. =================
    const kochooGroup = new THREE.Group();
    kochooGroup.position.set(KOCHOO_HOME_X, 0, 0);
    scene.add(kochooGroup);

    // Kochoo's legs: proper human legs — long thigh, long shin, white shoes.
    // (The pose system swings the leg groups and bends the thigh when seated.)
    const kLegL = new THREE.Group();
    kLegL.position.set(-0.115, 0.44, 0.04);
    const kLegR = new THREE.Group();
    kLegR.position.set(0.115, 0.44, 0.04);
    const kLegs = [kLegL, kLegR];
    for (const lg of kLegs) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.21, 12, 18), creamPlushMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(0, 0, 0.09);
      lg.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.22, 12, 18), creamPlushMat);
      shin.position.set(0, -0.21, 0.22);
      lg.add(shin);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.092, 18, 14), shoeWhiteMat);
      paw.scale.set(0.95, 0.65, 1.25);
      paw.position.set(0, -0.38, 0.26);
      lg.add(paw);
      kochooGroup.add(lg);
    }

    const kochooTorso = new THREE.Group();
    kochooTorso.position.set(0, 0.39, 0);
    kochooGroup.add(kochooTorso);

    // Fluffy cream plush inner torso
    kochooTorso.add(new THREE.Mesh(makeChubbyTorsoGeometry(1.0), creamPlushMat));

    // Open tailored AMC coat/jacket contoured cleanly outside torso (zero Z-fighting)
    const kJacketMat = portal === "reception" || portal === "billing" ? amcGreenPlush : whiteCoatMat;
    const kJacketSideMat = kJacketMat.clone();
    kJacketSideMat.side = THREE.DoubleSide;
    const kJacket = new THREE.Mesh(makeOpenJacketGeometry(1.0, 0.46), kJacketSideMat);
    kochooTorso.add(kJacket);

    // Soft jacket lapels framing the cream chest
    for (const sx of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.36, 8, 14), kJacketMat);
      lapel.position.set(sx * 0.135, 0.27, 0.272);
      lapel.rotation.z = sx * 0.06;
      kochooTorso.add(lapel);
    }

    const kBadge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.025), amcGreenPlush);
    kBadge.position.set(0.19, 0.34, 0.21);
    kBadge.rotation.y = 0.45;
    kochooTorso.add(kBadge);

    // White AMC cross on the green ID badge so it reads as a clinic badge
    for (const [cw, ch] of [
      [0.05, 0.012],
      [0.012, 0.05],
    ]) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 0.006), shirtCollarMat);
      cross.position.set(0.19, 0.34, 0.225);
      cross.rotation.y = 0.45;
      kochooTorso.add(cross);
    }

    // Neck, so the head sits on a body like a person, not floating above the coat
    const kNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.16, 20), kochooFaceMat);
    kNeck.position.set(0, 0.55, 0.01);
    kochooTorso.add(kNeck);

    // Shirt showing through the open coat + a neat collar at the neck
    const kShirt = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.32, 0.02), shirtMat);
    kShirt.position.set(0, 0.30, 0.30);
    kochooTorso.add(kShirt);
    for (const sx of [-1, 1]) {
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.015), shirtCollarMat);
      collar.position.set(sx * 0.075, 0.50, 0.26);
      collar.rotation.z = sx * 0.35;
      collar.rotation.x = -0.25;
      kochooTorso.add(collar);
    }

    // Stethoscope around the neck — Kochoo is the doctor in every portal, not only "doctor"
    {
      const tube = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 12, 28, Math.PI * 1.15), amcNavyMat);
      tube.position.set(0, 0.49, 0.09);
      tube.rotation.x = 0.88;
      tube.rotation.z = Math.PI + 0.1;
      kochooTorso.add(tube);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.024, 20), metalMat);
      bell.rotation.x = Math.PI / 2;
      bell.position.set(0, 0.31, 0.275);
      kochooTorso.add(bell);
    }

    const kHandMat = portal === "lab" ? gloveMat : creamPlushMat;

    // Two-segment arms (upper arm + forearm with a natural elbow bend) so
    // Kochoo can point, hold a chart and gesture like a person. The pose
    // system rotates the shoulder group; the forearm follows it.
    function buildKochooArm(side: -1 | 1): { arm: THREE.Group; forearm: THREE.Group } {
      const arm = new THREE.Group();
      arm.position.set(side * 0.295, 0.43, 0.03);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.15, 12, 16), kJacketMat);
      upper.position.y = -0.09;
      arm.add(upper);
      const forearm = new THREE.Group();
      forearm.position.set(0, -0.19, 0);
      forearm.rotation.x = -0.35; // relaxed natural elbow bend
      arm.add(forearm);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.14, 12, 16), kJacketMat);
      fore.position.y = -0.08;
      forearm.add(fore);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 10, 18), creamPlushMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.155;
      forearm.add(cuff);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 18, 14), kHandMat);
      hand.scale.set(0.9, 1.1, 0.75);
      hand.position.set(0, -0.20, 0.02);
      forearm.add(hand);
      return { arm, forearm };
    }

    const { arm: kochooLeftArm, forearm: kForearmL } = buildKochooArm(-1);
    kochooTorso.add(kochooLeftArm);
    const { arm: kochooRightArm, forearm: kForearmR } = buildKochooArm(1);
    // Thumb on the right hand, for pointing and holding things
    const kThumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.055, 8, 12), kHandMat);
    kThumb.position.set(0.045, -0.17, 0.05);
    kThumb.rotation.z = -0.5;
    kThumb.visible = false;
    kForearmR.add(kThumb);

    // Handheld 3D Role Props attached to Kochoo's Hands
    const propMap: Record<Exclude<HeldProp, "none">, THREE.Object3D> = {
      clipboard: (() => {
        const g = new THREE.Group();
        g.position.set(-0.04, -0.36, 0.12);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.02), whiteCoatMat);
        g.add(board);
        const clip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.03), amcGreenPlush);
        clip.position.y = 0.11;
        g.add(clip);
        return g;
      })(),
      pen: (() => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.18, 10), amcNavyMat);
        m.position.set(0, -0.36, 0.12);
        m.rotation.x = 0.8;
        return m;
      })(),
      phone: (() => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.04), amcNavyMat);
        m.position.set(-0.02, -0.36, 0.08);
        return m;
      })(),
      stethoscope: (() => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 18), metalMat);
        m.rotation.x = Math.PI / 2;
        m.position.set(0, -0.38, 0.12);
        return m;
      })(),
      tablet: (() => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.02), amcNavyMat);
        m.position.set(-0.05, -0.36, 0.12);
        return m;
      })(),
      testTube: (() => {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.16, 12),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2 })
        );
        m.position.set(0, -0.36, 0.11);
        return m;
      })(),
      medBox1: (() => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.10), amcGreenPlush);
        m.position.set(0, -0.37, 0.12);
        return m;
      })(),
      medBoxes2: (() => {
        const g = new THREE.Group();
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.09), amcGreenPlush);
        b1.position.set(-0.04, -0.37, 0.12);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.09), amberMat);
        b2.position.set(0.09, -0.35, 0.13);
        g.add(b1, b2);
        return g;
      })(),
      medBag: (() => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.20, 0.11), amcGreenPlush);
        m.position.set(0, -0.38, 0.14);
        return m;
      })(),
    };
    for (const pObj of Object.values(propMap)) {
      pObj.visible = false;
      kochooRightArm.add(pObj);
    }
    kochooTorso.add(kochooRightArm);

    // KOCHOO Head: soft round fluffy cream head, a little smaller than before
    // so the body reads as a person, not a toy — the doctor from the reference
    // photo: short dark hair under the topi, trimmed beard, big friendly eyes,
    // a small nose, gentle smile, white topi (no headphones — removed)
    const kochooHead = new THREE.Group();
    kochooHead.position.set(0, 0.77, 0.01);
    kochooTorso.add(kochooHead);

    // Big soft round fluffy head (sphere, not a square box) so Kochoo looks like a cuddly mascot
    const kHood = new THREE.Mesh(new THREE.SphereGeometry(0.335, 48, 32), creamPlushMat);
    kHood.scale.set(1.0, 0.92, 0.95);
    kochooHead.add(kHood);

    // Warm round face, gently proud of the fluffy head so the eyes and smile sit cleanly on it
    const kFaceWindow = new THREE.Mesh(new THREE.SphereGeometry(0.225, 32, 24), kochooFaceMat);
    kFaceWindow.scale.set(1.05, 0.85, 0.55);
    kFaceWindow.position.set(0, -0.015, 0.21);
    kochooHead.add(kFaceWindow);

    // Traditional White Muslim Topi sitting on the round head (snug traditional flat-domed profile)
    const topiGroup = new THREE.Group();
    topiGroup.position.set(0, 0.235, -0.01);
    const topiBand = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.24, 0.082, 32), whiteTopiMat);
    topiGroup.add(topiBand);
    const topiDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.225, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      whiteTopiMat
    );
    topiDome.scale.set(1, 0.48, 1);
    topiDome.position.y = 0.038;
    topiGroup.add(topiDome);
    const topiTrim = new THREE.Mesh(new THREE.TorusGeometry(0.238, 0.014, 12, 36), topiTrimMat);
    topiTrim.rotation.x = Math.PI / 2;
    topiTrim.position.y = -0.038;
    topiGroup.add(topiTrim);
    kochooHead.add(topiGroup);

    // Kochoo's short dark hair, like the doctor in the reference photo: a neat
    // fringe peeking out under the topi at the hairline, and short side hair
    for (const [hx, hy, hz, rx] of [
      [-0.13, 0.13, 0.27, 0.25],
      [0, 0.145, 0.28, 0],
      [0.13, 0.13, 0.27, -0.25],
    ] as const) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), kochooHairMat);
      tuft.scale.set(1.2, 0.7, 0.6);
      tuft.position.set(hx, hy, hz);
      tuft.rotation.z = rx;
      kochooHead.add(tuft);
    }
    for (const sx of [-1, 1]) {
      const sideHair = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), kochooHairMat);
      sideHair.scale.set(0.6, 1.0, 0.7);
      sideHair.position.set(sx * 0.29, 0.06, 0.12);
      kochooHead.add(sideHair);
      // Neat sideburn joining the hair to the beard
      const burn = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.06, 6, 10), kochooHairMat);
      burn.position.set(sx * 0.20, 0.0, 0.27);
      kochooHead.add(burn);
    }

    // Kochoo's neat trimmed beard + moustache, like the doctor in the photo:
    // tidy jaw beard, moustache above the smile, small soul patch below it
    {
      const chin = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), beardMat);
      chin.scale.set(1.05, 0.5, 0.55);
      chin.position.set(0, -0.185, 0.24);
      kochooHead.add(chin);
      for (const sx of [-1, 1]) {
        const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.10, 6, 10), beardMat);
        jaw.position.set(sx * 0.14, -0.10, 0.29);
        jaw.rotation.z = -sx * 0.5;
        kochooHead.add(jaw);
        const mo = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), beardMat);
        mo.scale.set(1.3, 0.5, 0.45);
        mo.position.set(sx * 0.027, -0.008, 0.335);
        kochooHead.add(mo);
      }
      const soul = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), beardMat);
      soul.scale.set(1, 1.2, 0.45);
      soul.position.set(0, -0.105, 0.325);
      kochooHead.add(soul);
    }

    // (No headphones: the visual check found the big over-ear headphones
    // were the single most robot-like feature. The doctor's photo has none.)

    // Subtle soft coral cheek ovals flush on face inset
    for (const sx of [-0.135, 0.135]) {
      const ch = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), softCheekMat);
      ch.scale.set(1.25, 0.72, 0.22);
      ch.position.set(sx, -0.05, 0.315);
      kochooHead.add(ch);
    }

    // Eyebrows — they give Kochoo a face that can look focused, kind or surprised
    for (const sx of [-1, 1]) {
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.055, 6, 12), eyebrowMat);
      brow.position.set(sx * 0.088, 0.115, 0.315);
      brow.rotation.z = Math.PI / 2 - sx * 0.12;
      kochooHead.add(brow);
    }

    // Small soft nose between the eyes and the smile
    const kNose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), kochooFaceMat);
    kNose.scale.set(0.9, 1.15, 0.7);
    kNose.position.set(0, -0.01, 0.335);
    kochooHead.add(kNose);

    // Big friendly glossy eyes with a bright shine (animated smoothly by scale — zero Z-fighting!)
    const kochooEyeGroups: THREE.Group[] = [];
    for (const sx of [-0.088, 0.088]) {
      const eg = new THREE.Group();
      eg.position.set(sx, 0.035, 0.315);

      const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.045, 18, 14), buttonEyeMat);
      eyeBall.scale.set(0.88, 1.15, 0.55);
      eg.add(eyeBall);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), eyeSpecMat);
      shine.position.set(0.013, 0.018, 0.024);
      eg.add(shine);

      kochooHead.add(eg);
      kochooEyeGroups.push(eg);
    }

    // Warm gentle smile right between the eyes
    const kochooSmile = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.009, 10, 20, Math.PI), kSmileMat);
    kochooSmile.position.set(0, -0.045, 0.32);
    kochooSmile.rotation.z = Math.PI;
    kochooHead.add(kochooSmile);

    const kochooOpenMouth = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), mouthCoralMat);
    kochooOpenMouth.scale.set(1.0, 1.25, 0.5);
    kochooOpenMouth.position.set(0, -0.053, 0.32);
    kochooOpenMouth.visible = false;
    kochooHead.add(kochooOpenMouth);

    if (portal === "lab") {
      const gogMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.25, roughness: 0.1 });
      const frMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      for (const sx of [-0.095, 0.095]) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.09, 0.015), gogMat);
        lens.position.set(sx, 0.03, 0.355);
        kochooHead.add(lens);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.009, 8, 20), frMat);
        rim.position.set(sx, 0.03, 0.36);
        kochooHead.add(rim);
      }
    }

    kochooGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    // ================= THE STAFF MEMBER ON DUTY IS THEIR PORTRAIT =================
    // The 3D cartoon body above is only the animation rig now: it still
    // moves, turns and bobs with the pose system, but it is hidden, and the
    // staff member's illustrated portrait is what the visitor sees. The
    // portrait rides on the group, so walking, running, dragging and sitting
    // all move it. The portrait is raised high enough that its bottom clears
    // the desk top (0.40), so the desk never hides the outfit or the AMC
    // logo. Which portrait shows is decided by the staffPhotoUrl prop — it
    // changes with the portal and with the Visit Story step, and the texture
    // is swapped live in animate() without rebuilding the scene.
    let staffTexUrl = STAFF_TEAM[STAFF_BY_PORTAL[portal]].photoUrl;
    const kochooPhoto = new THREE.Group();
    kochooPhoto.position.set(0, 0.9, 0.02);
    kochooGroup.add(kochooPhoto);
    const kochooCard = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.96),
      new THREE.MeshStandardMaterial({ color: 0x15324b, roughness: 0.6, side: THREE.DoubleSide })
    );
    kochooCard.position.set(0, 0, -0.012);
    kochooCard.userData.isPhoto = true;
    kochooCard.castShadow = false;
    kochooCard.receiveShadow = false;
    kochooPhoto.add(kochooCard);
    const kochooTex = new THREE.TextureLoader().load(staffTexUrl);
    kochooTex.colorSpace = THREE.SRGBColorSpace;
    kochooTex.anisotropy = 4;
    const kochooPhotoMat = new THREE.MeshBasicMaterial({ map: kochooTex, side: THREE.DoubleSide });
    const kochooPhotoMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.88),
      kochooPhotoMat
    );
    kochooPhotoMesh.userData.isPhoto = true;
    kochooPhotoMesh.castShadow = false;
    kochooPhotoMesh.receiveShadow = false;
    kochooPhoto.add(kochooPhotoMesh);
    // Hide every 3D body mesh — only the photo (and its card) shows
    kochooGroup.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh && !m.userData.isPhoto) m.visible = false;
    });

    // ================= CHARACTER 2: POCHOO THE PATIENT =================
    // The 3D body built below is only the hidden animation rig (it moves
    // with the pose system). What the visitor sees is the young man's real
    // photo, added as a cutout plane just below. =================
    const pochooGroup = new THREE.Group();
    pochooGroup.position.set(POCHOO_HOME_X, 0, 0.04);
    scene.add(pochooGroup);

    // Pochoo's legs: cream shalwar trousers, brown sneakers. (Slightly shorter
    // than Kochoo's legs, so the patient reads as a different, smaller person.)
    const pLegL = new THREE.Group();
    pLegL.position.set(-0.11, 0.42, 0.04);
    const pLegR = new THREE.Group();
    pLegR.position.set(0.11, 0.42, 0.04);
    const pLegs = [pLegL, pLegR];
    for (const lg of pLegs) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.070, 0.19, 12, 16), creamPlushMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(0, 0, 0.10);
      lg.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.20, 12, 16), creamPlushMat);
      shin.position.set(0, -0.19, 0.21);
      lg.add(shin);
      // Brown sneaker with a white sole
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), shoeBrownMat);
      shoe.scale.set(0.95, 0.62, 1.32);
      shoe.position.set(0, -0.35, 0.25);
      lg.add(shoe);
      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.086, 0.022, 16), shoeWhiteMat);
      sole.scale.set(0.95, 1, 1.3);
      sole.position.set(0, -0.388, 0.25);
      lg.add(sole);
      pochooGroup.add(lg);
    }

    const pochooTorso = new THREE.Group();
    pochooTorso.position.set(0, 0.38, -0.02);
    pochooGroup.add(pochooTorso);

    // Olive-green kurta, like the reference person's shirt — everyday patient
    // clothes, not a doctor's coat, not a robot suit
    pochooTorso.add(new THREE.Mesh(makeChubbyTorsoGeometry(0.93), kurtaMat));

    // Kurta collar + front placket with two buttons, so the kurta reads as a kurta
    const pCollar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 10, 24, Math.PI * 1.45), kurtaMat);
    pCollar.rotation.x = Math.PI / 2 + 0.12;
    pCollar.rotation.z = Math.PI * 0.78;
    pCollar.position.set(0, 0.47, 0.01);
    pochooTorso.add(pCollar);
    const pPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.30, 0.012), shirtCollarMat);
    pPlacket.position.set(0, 0.30, 0.285);
    pochooTorso.add(pPlacket);
    for (const by of [0.36, 0.26]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), shirtCollarMat);
      btn.scale.set(1, 1, 0.5);
      btn.position.set(0, by, 0.29);
      pochooTorso.add(btn);
    }

    // Neck, warm skin like the face
    const pNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 20), pochooSkinMat);
    pNeck.position.set(0, 0.53, 0.01);
    pochooTorso.add(pNeck);

    // Two-segment arms in kurta sleeves, with skin hands and a natural elbow bend
    function buildPochooArm(side: -1 | 1): THREE.Group {
      const arm = new THREE.Group();
      arm.position.set(side * 0.27, 0.41, 0.02);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.15, 12, 16), kurtaMat);
      upper.position.y = -0.09;
      arm.add(upper);
      const forearm = new THREE.Group();
      forearm.position.set(0, -0.19, 0);
      forearm.rotation.x = -0.3;
      arm.add(forearm);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.14, 12, 16), kurtaMat);
      fore.position.y = -0.08;
      forearm.add(fore);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 14), pochooSkinMat);
      hand.scale.set(0.9, 1.1, 0.75);
      hand.position.set(0, -0.19, 0.02);
      forearm.add(hand);
      return arm;
    }
    const pochooLeftArm = buildPochooArm(-1);
    pochooTorso.add(pochooLeftArm);
    const pochooRightArm = buildPochooArm(1);
    pochooTorso.add(pochooRightArm);

    // POCHOO Head: the reference person's face — light warm skin, dark wavy
    // side-swept hair, thick cheeky brows, big brown eyes, trimmed beard,
    // a real smile (no headphones — removed)
    const pochooHead = new THREE.Group();
    pochooHead.position.set(0, 0.74, 0.02);
    pochooTorso.add(pochooHead);

    // Warm round skin head (sphere, soft and cuddly like the video mascots)
    const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 48, 32), pochooSkinMat);
    pHead.scale.set(1.0, 0.92, 0.95);
    pochooHead.add(pHead);

    // Dark wavy hair, swept to one side like the reference person: a cap over
    // the top and back, plus soft wave tufts sweeping across the forehead and
    // one fringe lock falling down over the forehead on the right side
    const pHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.325, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
      pochooHairMat
    );
    pHair.scale.set(1.0, 0.92, 0.95);
    pHair.position.set(0, 0.02, -0.015);
    pochooHead.add(pHair);
    for (const [tx, ty, tz, rz, s] of [
      [-0.12, 0.25, 0.08, 0.35, 1.0],
      [0.0, 0.28, 0.07, 0.15, 1.1],
      [0.13, 0.25, 0.07, -0.2, 1.05],
      [0.23, 0.17, 0.06, -0.45, 0.9],
    ] as const) {
      const wave = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), pochooHairMat);
      wave.scale.set(1.3 * s, 0.6 * s, 1.0 * s);
      wave.position.set(tx, ty, tz);
      wave.rotation.z = rz;
      pochooHead.add(wave);
    }
    // Fringe lock falling over the forehead, like the reference person's hair
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), pochooHairMat);
    fringe.scale.set(1.0, 1.5, 0.5);
    fringe.position.set(0.17, 0.09, 0.26);
    fringe.rotation.z = -0.3;
    pochooHead.add(fringe);

    // (No headphones for Pochoo either: the user wants him to look like the
    // photo person, not a headset robot. His photo has none.)

    // Big dark brown eyes with a bright shine, like the reference person
    const pochooEyeGroups: THREE.Group[] = [];
    for (const sx of [-0.085, 0.085]) {
      const eg = new THREE.Group();
      eg.position.set(sx, 0.03, 0.29);
      const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 14), pochooEyeMat);
      eyeBall.scale.set(0.88, 1.15, 0.55);
      eg.add(eyeBall);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), eyeSpecMat);
      shine.position.set(0.012, 0.017, 0.024);
      eg.add(shine);
      pochooHead.add(eg);
      pochooEyeGroups.push(eg);
    }

    // Thick brows like the reference person, one cheekily raised higher than
    // the other — the mischievous look. (Worried inner lift is gone; he is
    // playful now, worried only when the doctor orders him.)
    for (const sx of [-1, 1]) {
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.06, 6, 12), eyebrowMat);
      brow.position.set(sx * 0.082, sx === -1 ? 0.115 : 0.10, 0.285);
      brow.rotation.z = Math.PI / 2 + sx * 0.12;
      pochooHead.add(brow);
    }

    // Small nose and soft cheeks
    const pNose = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), pochooSkinMat);
    pNose.scale.set(0.9, 1.15, 0.7);
    pNose.position.set(0, -0.012, 0.305);
    pochooHead.add(pNose);
    for (const sx of [-0.125, 0.125]) {
      const ch = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), softCheekMat);
      ch.scale.set(1.25, 0.72, 0.22);
      ch.position.set(sx, -0.05, 0.285);
      pochooHead.add(ch);
    }

    // Pochoo's trimmed beard + moustache with a soul patch, like the reference
    // person — a touch fuller and wavier than Kochoo's neat doctor beard
    {
      const chin = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), beardMat);
      chin.scale.set(1.05, 0.55, 0.6);
      chin.position.set(0, -0.19, 0.18);
      pochooHead.add(chin);
      for (const sx of [-1, 1]) {
        const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.11, 6, 10), beardMat);
        jaw.position.set(sx * 0.15, -0.10, 0.27);
        jaw.rotation.z = -sx * 0.5;
        pochooHead.add(jaw);
        const mo = new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 10), beardMat);
        mo.scale.set(1.35, 0.5, 0.45);
        mo.position.set(sx * 0.028, -0.01, 0.305);
        pochooHead.add(mo);
        // Sideburn joining the wavy hair to the beard
        const burn = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.08, 6, 10), pochooHairMat);
        burn.position.set(sx * 0.27, 0.02, 0.14);
        pochooHead.add(burn);
      }
      const soul = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), beardMat);
      soul.scale.set(1, 1.3, 0.45);
      soul.position.set(0, -0.10, 0.29);
      pochooHead.add(soul);
    }

    // A real smile, plus an open mouth for laughing and surprised "O" moments
    const pochooSmile = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 10, 20, Math.PI), kSmileMat);
    pochooSmile.position.set(0, -0.045, 0.30);
    pochooSmile.rotation.z = Math.PI;
    pochooHead.add(pochooSmile);
    const pochooOpenMouth = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), mouthCoralMat);
    pochooOpenMouth.scale.set(1.0, 1.25, 0.5);
    pochooOpenMouth.position.set(0, -0.053, 0.30);
    pochooOpenMouth.visible = false;
    pochooHead.add(pochooOpenMouth);

    pochooGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    // ================= POCHOO IS HIS ILLUSTRATED PORTRAIT =================
    // Same as the staff member: the 3D cartoon body is only the hidden
    // animation rig, and the young man's illustrated portrait (olive shirt,
    // no headwear) is what the visitor sees. It rides on the group, so it
    // walks, runs, hides and sits with the pose system. It is raised so its
    // bottom clears the chair seat, and it is opaque, so no chair back can
    // ever show through across his chin or neck.
    const pochooPhoto = new THREE.Group();
    pochooPhoto.position.set(0, 0.88, 0.02);
    pochooGroup.add(pochooPhoto);
    const pochooTex = new THREE.TextureLoader().load(POCHOO_PHOTO_URL);
    pochooTex.colorSpace = THREE.SRGBColorSpace;
    pochooTex.anisotropy = 4;
    const pochooPhotoMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.88),
      new THREE.MeshBasicMaterial({ map: pochooTex, transparent: true, side: THREE.DoubleSide })
    );
    pochooPhotoMesh.userData.isPhoto = true;
    pochooPhotoMesh.castShadow = false;
    pochooPhotoMesh.receiveShadow = false;
    pochooPhoto.add(pochooPhotoMesh);
    // Hide every 3D body mesh — only the photo shows
    pochooGroup.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh && !m.userData.isPhoto) m.visible = false;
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
      camera.position.z = aspect < 1.8 ? 8.2 : aspect < 2.8 ? 6.6 : 5.3;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    function eyeScaleYForExpr(expr: EyeExpr, t: number, defaultY: number): number {
      if (expr === "sleepy") return 0.36;
      if (expr === "squint") return 0.26;
      if (expr === "wide") return 1.24;
      if (expr === "wink") return 0.14;
      if (expr === "confused") return 0.72;
      return t % 3.8 > 3.64 ? 0.10 : defaultY;
    }

    function applyKochooMouth(mExpr: MouthExpr) {
      if (mExpr === "openLaugh" || mExpr === "surprisedO" || mExpr === "yawn") {
        kochooOpenMouth.visible = true;
        kochooSmile.visible = false;
        kochooOpenMouth.scale.set(
          mExpr === "openLaugh" ? 1.2 : 0.9,
          mExpr === "yawn" ? 1.35 : 1.05,
          0.5
        );
      } else {
        kochooOpenMouth.visible = false;
        kochooSmile.visible = true;
        const sy = mExpr === "grin" ? 1.25 : mExpr === "funny" ? 0.7 : mExpr === "calm" ? 0.55 : 1.0;
        kochooSmile.scale.set(1, sy, 1);
      }
    }

    // Pochoo's real mouth now: a smile that flattens when he is worried
    // ("calm") and an open mouth for laughing, surprise and yawning — the
    // same living mouth as Kochoo's, not an LED dot.
    function applyPochooMouth(mExpr: MouthExpr) {
      if (mExpr === "openLaugh" || mExpr === "surprisedO" || mExpr === "yawn") {
        pochooOpenMouth.visible = true;
        pochooSmile.visible = false;
        pochooOpenMouth.scale.set(
          mExpr === "openLaugh" ? 1.2 : 0.9,
          mExpr === "yawn" ? 1.35 : 1.05,
          0.5
        );
      } else {
        pochooOpenMouth.visible = false;
        pochooSmile.visible = true;
        const sy = mExpr === "grin" ? 1.25 : mExpr === "funny" ? 0.7 : mExpr === "calm" ? 0.5 : 1.0;
        pochooSmile.scale.set(1, sy, 1);
      }
    }

    function applyLegPose(legs: THREE.Group[], pose: CharacterPose, t: number) {
      const stride = pose.walkStride;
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

      // Swap the staff portrait live when the portal or the Visit Story step
      // changes who is on duty — no scene rebuild, just a new texture.
      const wantStaffUrl = st.staffPhotoUrl || staffTexUrl;
      if (wantStaffUrl !== staffTexUrl) {
        staffTexUrl = wantStaffUrl;
        new THREE.TextureLoader().load(wantStaffUrl, (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          kochooPhotoMat.map = tex;
          kochooPhotoMat.needsUpdate = true;
        });
      }

      // Handheld props belong to the hidden 3D rig, so they stay hidden —
      // the portraits are the characters now, and a floating clipboard would
      // look wrong. (The portraits already show each person holding their
      // own work tool: test tube, medicine box, clipboard, laptop.)
      for (const obj of Object.values(propMap)) {
        obj.visible = false;
      }
      kThumb.visible = false;
      topiGroup.position.y += ((0.235 + (kp.topiLift || 0)) - topiGroup.position.y) * 0.22;

      starBall.position.y = 0.18 + Math.abs(Math.sin(t * 2.5)) * 0.05;
      hideStar.rotation.y = t * 1.4;
      hidePropGroup.scale.setScalar(frame.showHideProp ? 1.06 : 1.0);

      // Smooth Pose Blending for KOCHOO — plus a small walk bob with real
      // weight: the body rises and falls a little with each step instead of
      // gliding flat like a toy.
      const kBob = kp.walkStride > 0 ? Math.abs(Math.sin(t * 11 * kp.walkStride)) * 0.035 : 0;
      kochooGroup.position.x += (KOCHOO_HOME_X + kp.x + d.kx - kochooGroup.position.x) * 0.18;
      kochooGroup.position.y += (kp.y + d.ky + kBob - kochooGroup.position.y) * 0.2;
      kochooGroup.position.z += (kp.z - kochooGroup.position.z) * 0.18;
      kochooGroup.rotation.y += (kp.rotY - kochooGroup.rotation.y) * 0.18;

      kochooTorso.rotation.x += (kp.torsoRotX - kochooTorso.rotation.x) * 0.18;
      kochooTorso.rotation.z += (kp.torsoRotZ - kochooTorso.rotation.z) * 0.18;
      kochooTorso.scale.y = 1 + Math.sin(t * 2.6) * 0.015;

      kochooHead.rotation.x += (kp.headRotX - kochooHead.rotation.x) * 0.2;
      kochooHead.rotation.y += (kp.headRotY - kochooHead.rotation.y) * 0.2;
      kochooHead.rotation.z += (kp.headRotZ - kochooHead.rotation.z) * 0.2;

      // The portrait is the character: it turns, nods and tilts with the head,
      // breathes gently, laughs a little bigger, and dips down when he sits.
      // It ALWAYS faces the viewer: it counter-rotates against the hidden
      // rig's turn, so it never shows its edge or its dark navy back — even
      // in the chase, when the rig turns right around. When he walks, the
      // portrait steps instead of gliding: a step bounce on each footfall,
      // a side-to-side step sway, a slight forward lean, and a small
      // alternating yaw — so the chase reads as walking, not sliding.
      const kStride = kp.walkStride;
      const kStep = kStride > 0 ? Math.abs(Math.sin(t * 11 * kStride)) : 0;
      const kSway = kStride > 0 ? Math.sin(t * 11 * kStride) : 0;
      const kFaceY = THREE.MathUtils.clamp(
        -kochooGroup.rotation.y + kp.headRotY * 0.25 + kSway * 0.05,
        -0.4,
        0.4
      );
      kochooPhoto.rotation.y += (kFaceY - kochooPhoto.rotation.y) * 0.25;
      kochooPhoto.rotation.x += ((kp.headRotX * 0.3 + (kStride > 0 ? 0.08 : 0)) - kochooPhoto.rotation.x) * 0.2;
      kochooPhoto.rotation.z += ((kp.headRotZ * 0.3 + kSway * 0.05) - kochooPhoto.rotation.z) * 0.2;
      const kPhotoScale =
        (1 + Math.sin(t * 2.6) * 0.008) *
        (kp.mouth === "openLaugh" ? 1.05 : kp.mouth === "surprisedO" ? 1.03 : 1.0);
      const kS = kochooPhoto.scale.x + (kPhotoScale - kochooPhoto.scale.x) * 0.2;
      kochooPhoto.scale.setScalar(kS);
      kochooPhoto.position.x += (kSway * 0.03 - kochooPhoto.position.x) * 0.2;
      kochooPhoto.position.y += ((0.9 - (kp.seated ? 0.04 : 0) + kStep * 0.06) - kochooPhoto.position.y) * 0.2;

      kochooLeftArm.rotation.x += (kp.leftArmX - kochooLeftArm.rotation.x) * 0.22;
      kochooLeftArm.rotation.z += (kp.leftArmZ - kochooLeftArm.rotation.z) * 0.22;
      kochooRightArm.rotation.x += (kp.rightArmX - kochooRightArm.rotation.x) * 0.22;
      kochooRightArm.rotation.z += (kp.rightArmZ - kochooRightArm.rotation.z) * 0.22;

      applyLegPose(kLegs, kp, t);

      const kEyeSY = eyeScaleYForExpr(kp.eye, t, 1.0);
      kochooEyeGroups.forEach((eg, i) => {
        const tgt = kp.eye === "wink" && i === 0 ? 1.0 : kEyeSY;
        eg.scale.y += (tgt - eg.scale.y) * 0.28;
        eg.scale.x += ((kp.eye === "wide" ? 1.18 : 1.0) - eg.scale.x) * 0.25;
      });
      applyKochooMouth(kp.mouth);

      // Smooth Pose Blending for POCHOO — same walk bob with weight as Kochoo
      const pBob = pp.walkStride > 0 ? Math.abs(Math.sin(t * 11 * pp.walkStride + 0.5)) * 0.035 : 0;
      pochooGroup.position.x += (POCHOO_HOME_X + pp.x + d.px - pochooGroup.position.x) * 0.16;
      pochooGroup.position.y += (pp.y + d.py + pBob - pochooGroup.position.y) * 0.2;
      pochooGroup.position.z += ((0.04 + pp.z) - pochooGroup.position.z) * 0.16;
      pochooGroup.rotation.y += (pp.rotY - pochooGroup.rotation.y) * 0.16;

      pochooTorso.rotation.x += (pp.torsoRotX - pochooTorso.rotation.x) * 0.16;
      pochooTorso.rotation.z += (pp.torsoRotZ - pochooTorso.rotation.z) * 0.16;
      pochooTorso.scale.y = 1 + Math.sin(t * 1.8 + 1.0) * 0.013;

      pochooHead.rotation.x += (pp.headRotX - pochooHead.rotation.x) * 0.18;
      pochooHead.rotation.y += (pp.headRotY - pochooHead.rotation.y) * 0.18;
      pochooHead.rotation.z += (pp.headRotZ - pochooHead.rotation.z) * 0.18;

      // The portrait is the character: it turns, nods and tilts with the head,
      // breathes gently, laughs a little bigger, and dips down when he sits
      // on the exam chair. It ALWAYS faces the viewer, counter-rotating
      // against the rig's turn so it never shows its edge or back. When he
      // walks or runs, the portrait steps instead of gliding: a step bounce
      // on each footfall, a side-to-side step sway, a slight forward lean,
      // and a small alternating yaw.
      const pStride = pp.walkStride;
      const pStep = pStride > 0 ? Math.abs(Math.sin(t * 11 * pStride + 0.5)) : 0;
      const pSway = pStride > 0 ? Math.sin(t * 11 * pStride + 0.5) : 0;
      const pFaceY = THREE.MathUtils.clamp(
        -pochooGroup.rotation.y + pp.headRotY * 0.25 + pSway * 0.05,
        -0.4,
        0.4
      );
      pochooPhoto.rotation.y += (pFaceY - pochooPhoto.rotation.y) * 0.22;
      pochooPhoto.rotation.x += ((pp.headRotX * 0.3 + (pStride > 0 ? 0.08 : 0)) - pochooPhoto.rotation.x) * 0.18;
      pochooPhoto.rotation.z += ((pp.headRotZ * 0.3 + pSway * 0.05) - pochooPhoto.rotation.z) * 0.18;
      const pPhotoScale =
        (1 + Math.sin(t * 1.8 + 1.0) * 0.008) *
        (pp.mouth === "openLaugh" ? 1.05 : pp.mouth === "surprisedO" ? 1.03 : 1.0);
      const pS = pochooPhoto.scale.x + (pPhotoScale - pochooPhoto.scale.x) * 0.18;
      pochooPhoto.scale.setScalar(pS);
      pochooPhoto.position.x += (pSway * 0.03 - pochooPhoto.position.x) * 0.18;
      pochooPhoto.position.y += ((0.88 - (pp.seated ? 0.04 : 0) + pStep * 0.06) - pochooPhoto.position.y) * 0.18;

      pochooLeftArm.rotation.x += (pp.leftArmX - pochooLeftArm.rotation.x) * 0.18;
      pochooLeftArm.rotation.z += (pp.leftArmZ - pochooLeftArm.rotation.z) * 0.18;
      pochooRightArm.rotation.x += (pp.rightArmX - pochooRightArm.rotation.x) * 0.18;
      pochooRightArm.rotation.z += (pp.rightArmZ - pochooRightArm.rotation.z) * 0.18;

      applyLegPose(pLegs, pp, t);

      const pEyeSY = eyeScaleYForExpr(pp.eye, t + 1.6, 0.92);
      pochooEyeGroups.forEach((eg, i) => {
        const tgt = pp.eye === "wink" && i === 0 ? 0.95 : pEyeSY;
        eg.scale.y += (tgt - eg.scale.y) * 0.26;
        eg.scale.x += ((pp.eye === "wide" ? 1.18 : pp.eye === "squint" ? 1.18 : 1.0) - eg.scale.x) * 0.25;
      });
      applyPochooMouth(pp.mouth);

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
          projVec.set(kochooGroup.position.x, kochooGroup.position.y + 0.9, kochooGroup.position.z).project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          kochooHitRef.current.style.transform = `translate3d(${Math.round(sx - 56)}px, ${Math.round(sy - 72)}px, 0)`;
        }
        if (pochooHitRef.current) {
          projVec.set(pochooGroup.position.x, pochooGroup.position.y + 0.88, pochooGroup.position.z).project(camera);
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
        title={`${staffName} — Drag, click, or double-click!`}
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

