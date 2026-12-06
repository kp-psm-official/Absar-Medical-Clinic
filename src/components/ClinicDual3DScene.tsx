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
import {
  STAFF_BY_PORTAL,
  STAFF_TEAM,
  type MusePortal,
  type StaffRoleId,
} from "@/lib/muse-config";
import {
  KOCHOO_FACE_DATA_URI,
  POCHOO_FACE_DATA_URI,
} from "@/lib/kochoo-pochoo-faces";

export interface DragWorldOffsets {
  kx: number;
  ky: number;
  px: number;
  py: number;
}

// Semi-realistic proportions (head ~1/6 of height, total height ~1.5):
// standing hip height, seated hip height (chair seat 0.35 + thigh radius),
// and the drop applied to a seated character's group so their hips sit
// on the chair instead of floating at standing height.
const HIP_Y_KOCHOO = 0.78;
const HIP_Y_POCHOO = 0.74;
const SEATED_HIP_Y = 0.44;
const SEAT_DROP_KOCHOO = HIP_Y_KOCHOO - SEATED_HIP_Y; // 0.34
const SEAT_DROP_POCHOO = HIP_Y_POCHOO - SEATED_HIP_Y; // 0.30
// Semi-realistic head radii (old doll heads were 0.335 / 0.32 — nearly a
// quarter of the whole figure). Head diameter 0.26 on a ~1.5 figure is
// about 1:6, the semi-realistic 3D look of the approved previews.
const HEAD_R_KOCHOO = 0.13;
const HEAD_R_POCHOO = 0.125;

// Claude's update (files__5.zip): the approved doctor and patient faces,
// uploaded to the free Backblaze B2 bucket and served through the site's
// /api/photo proxy, so the 3D heads never depend on a binary file in the
// repo. The embedded data URIs (see src/lib/kochoo-pochoo-faces.ts) stay
// as the fallback if the B2 photo fails to load. The faces are painted as
// curved caps hugging the front of the 3D heads — there are NO photo cards,
// NO framed busts, NO flat planes anywhere.
// The DOCTOR'S face is used for EVERY staff member (the user's rule:
// same face, different outfit per role); Pochoo keeps his own face.
const KOCHOO_FACE_URL = "/api/photo?key=amc%2Fphotos%2Fdoctors%2F20261206-96c299314ad65d4f.png";
const POCHOO_FACE_URL = "/api/photo?key=amc%2Fphotos%2Fstaff%2F20261206-9086c11145e9ff76.png";

// Load a face texture from the B2 /api/photo URL first; if that fails,
// fall back to the embedded data URI. If both fail, the caller keeps the
// procedural fallback face (the character never has a blank head).
function loadFaceTexture(
  primaryUrl: string,
  fallbackUrl: string,
  mat: THREE.MeshStandardMaterial,
  onLoaded: () => void
) {
  const loader = new THREE.TextureLoader();
  loader.load(
    primaryUrl,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      mat.map = tex;
      mat.needsUpdate = true;
      onLoaded();
    },
    undefined,
    () => {
      loader.load(
        fallbackUrl,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          mat.map = tex;
          mat.needsUpdate = true;
          onLoaded();
        },
        undefined,
        () => {
          // Both sources failed: the procedural face stays visible.
        }
      );
    }
  );
}

interface FaceCapSpec {
  radius: number;
  phiStart: number;
  phiLength: number;
  thetaStart: number;
  thetaLength: number;
}

// A point on a spherical face cap, from a position in the face photo
// (fx, fy: 0..1, left-to-right, top-to-bottom). three.js sphere
// parametrisation: phi is measured from +X around Y, theta from +Y down,
// and the cap is centred on +Z (the front of the face). Returns the point
// and its outward normal, both in cap-local space.
function faceCapPoint(
  spec: FaceCapSpec,
  fx: number,
  fy: number
): { position: THREE.Vector3; normal: THREE.Vector3 } {
  const phi = spec.phiStart + fx * spec.phiLength;
  const theta = spec.thetaStart + fy * spec.thetaLength;
  const position = new THREE.Vector3(
    -spec.radius * Math.cos(phi) * Math.sin(theta),
    spec.radius * Math.cos(theta),
    spec.radius * Math.sin(phi) * Math.sin(theta)
  );
  return { position, normal: position.clone().normalize() };
}

// The same cap point in head space, where the head is scaled
// (sx, sy, sz): positions scale like positions, normals by the
// inverse-transpose (divide by the scale, then normalise).
function faceCapPointHead(
  spec: FaceCapSpec,
  headScale: { x: number; y: number; z: number },
  fx: number,
  fy: number
): { position: THREE.Vector3; normal: THREE.Vector3 } {
  const { position, normal } = faceCapPoint(spec, fx, fy);
  return {
    position: new THREE.Vector3(
      position.x * headScale.x,
      position.y * headScale.y,
      position.z * headScale.z
    ),
    normal: new THREE.Vector3(
      normal.x / headScale.x,
      normal.y / headScale.y,
      normal.z / headScale.z
    ).normalize(),
  };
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

// Round AMC badge, exactly as on the doctor's coat in the approved photo:
// white disc, green ring, green cross, bold "AMC" letters.
function makeAmcBadgeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(128, 128, 124, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#087f5b";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 116, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#087f5b";
    ctx.fillRect(112, 52, 32, 84);
    ctx.fillRect(86, 78, 84, 32);
    ctx.font = "900 64px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#15324b";
    ctx.fillText("AMC", 128, 188);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Coat pocket patch, as in the approved photo: white patch, green cross,
// "ABSAR MEDICAL CLINIC" in green capitals.
function makeAmcPocketTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = "#087f5b";
    ctx.fillRect(28, 34, 20, 56);
    ctx.fillRect(10, 52, 56, 20);
    ctx.font = "900 26px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#087f5b";
    ctx.fillText("ABSAR", 84, 52);
    ctx.fillText("MEDICAL CLINIC", 84, 88);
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
  const staff = STAFF_TEAM[STAFF_BY_PORTAL[portal]];
  // No-WebGL fallback: simple drawn cartoon figures, never photos.
  // Outfit colour follows the staff member on duty; Pochoo wears light blue.
  const outfit: Record<string, string> = {
    receptionist: "#15324B",
    doctor: "#f8fafc",
    labtech: "#f8fafc",
    pharmacist: "#087F5B",
    admin: "#15324B",
  };
  const outfitColor = outfit[staff.id] || "#f8fafc";
  const staffLegsColor = staff.id === "doctor" ? "#087F5B" : "#15324B";
  const isWoman = staff.id === "receptionist";
  return (
    <svg viewBox="0 0 560 190" className="w-full h-full select-none bg-transparent" aria-label={`Kochoo and Pochoo — ${animName}`}>
      {/* Work Base (Left): the staff member on duty, Pochoo the patient beside them.
          Furniture sits BELOW the figures now, never across a face or body. */}
      <g>
        <rect x="40" y="150" width="110" height="26" rx="8" fill="#15324B" />
        {/* Staff cartoon figure: head, hair/beard, torso in role outfit with AMC badge */}
        <g>
          <circle cx="95" cy="42" r="26" fill="#f6b194" stroke="#15324B" strokeWidth="1.5" />
          {isWoman ? (
            <path d="M69 42 a26 26 0 0 1 52 0 l0 6 -8 0 a22 22 0 0 0 -36 0 z" fill="#2a211c" />
          ) : (
            <path d="M69 40 a26 26 0 0 1 52 0 l0 -4 -52 0 z" fill="#23201d" />
          )}
          {!isWoman && <path d="M76 58 a20 14 0 0 0 38 0 l-4 10 a16 10 0 0 1 -30 0 z" fill="#241c18" />}
          <circle cx="86" cy="40" r="2.5" fill="#111827" />
          <circle cx="104" cy="40" r="2.5" fill="#111827" />
          <path d="M88 54 q7 6 14 0" fill="none" stroke="#3e2723" strokeWidth="2" strokeLinecap="round" />
          <rect x="72" y="70" width="46" height="62" rx="12" fill={outfitColor} stroke="#15324B" strokeWidth="1.5" />
          <circle cx="108" cy="84" r="6" fill="#087F5B" />
          <path d="M108 80 v8 M104 84 h8" stroke="#ffffff" strokeWidth="2" />
          <rect x="60" y="76" width="10" height="42" rx="5" fill={outfitColor} stroke="#15324B" strokeWidth="1" />
          <rect x="120" y="76" width="10" height="42" rx="5" fill={outfitColor} stroke="#15324B" strokeWidth="1" />
          <rect x="76" y="132" width="12" height="26" rx="4" fill={staffLegsColor} />
          <rect x="102" y="132" width="12" height="26" rx="4" fill={staffLegsColor} />
        </g>
        <text x="95" y="178" fontSize="10" fill="#15324B" fontWeight="bold" textAnchor="middle">{staff.name} — {staff.title}</text>

        <rect x="195" y="140" width="58" height="30" rx="10" fill="#15324B" />
        {/* Pochoo cartoon figure: wavy hair, beard, light-blue kurta */}
        <g>
          <circle cx="224" cy="46" r="24" fill="#f6c2a6" stroke="#15324B" strokeWidth="1.5" />
          <path d="M200 44 a24 24 0 0 1 48 0 l0 -4 -48 0 z" fill="#2a211c" />
          <path d="M206 60 a18 13 0 0 0 36 0 l-4 9 a14 9 0 0 1 -28 0 z" fill="#241c18" />
          <circle cx="216" cy="44" r="2.5" fill="#3b2416" />
          <circle cx="232" cy="44" r="2.5" fill="#3b2416" />
          <path d="M217 58 q7 6 14 0" fill="none" stroke="#3e2723" strokeWidth="2" strokeLinecap="round" />
          <rect x="203" y="72" width="42" height="58" rx="12" fill="#a9cdea" stroke="#15324B" strokeWidth="1.5" />
          <rect x="192" y="78" width="10" height="38" rx="5" fill="#a9cdea" stroke="#15324B" strokeWidth="1" />
          <rect x="246" y="78" width="10" height="38" rx="5" fill="#a9cdea" stroke="#15324B" strokeWidth="1" />
          <rect x="207" y="130" width="12" height="26" rx="4" fill="#a9cdea" />
          <rect x="229" y="130" width="12" height="26" rx="4" fill="#a9cdea" />
        </g>
        <text x="224" y="178" fontSize="10" fill="#15324B" fontWeight="bold" textAnchor="middle">Pochoo — Patient</text>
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
  staffRole,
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
  /** The staff role on duty right now (changes with portal and story step). */
  staffRole: StaffRoleId;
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
    staffRole,
  });
  stateRef.current = {
    activeAnimId,
    animStartedAt,
    animated,
    dragOffsets,
    staffRole,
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
      // Skin tone sampled from the doctor's cheek in the approved photo.
      color: 0xf6b194,
      roughness: 0.78,
      sheen: 0.45,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color(0xfff5ed),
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
    // warm skin, hair and a light-blue shalwar kameez, see the materials defined below.)

    // Kochoo (doctor): AMC GREEN scrubs under the open white coat, like the
    // approved semi-realistic preview (green #087B59). The white shirt is
    // kept for the Receptionist/Admin blazer roles (swapped in applyStaffRole).
    const scrubsMat = new THREE.MeshPhysicalMaterial({
      color: 0x087b59,
      roughness: 0.8,
      sheen: 0.5,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0x6ee7b7),
    });
    const shirtMat = scrubsMat;
    const whiteShirtMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.75,
      sheen: 0.6,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xffffff),
    });
    const shirtCollarMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.7, sheen: 0.6 });
    // Kochoo's trousers: green scrub pants for the Doctor, swapped per role
    // in applyStaffRole (white for Lab/Pharmacy, navy for Reception/Admin).
    const kTrouserMat = new THREE.MeshStandardMaterial({ color: 0x087b59, roughness: 0.8 });

    // Pochoo (patient): warm light skin like the reference person, dark wavy
    // hair, full beard, light-blue shalwar kameez, brown khussa shoes
    const pochooSkinMat = new THREE.MeshPhysicalMaterial({
      // Skin tone sampled from the patient's cheek in the approved photo.
      color: 0xf6c2a6,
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
      color: 0xa9cdea,
      roughness: 0.80,
      sheen: 0.75,
      sheenRoughness: 0.60,
      sheenColor: new THREE.Color(0xe8f1f8),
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

    // ================= CHARACTER 1: THE STAFF MEMBER (KOCHOO) =================
    // A real moveable semi-realistic 3D figure: articulated body, two-segment arms with
    // hands, two-segment legs that step and sit. The FACE is the doctor's
    // face from the approved photo, painted as a curved cap on the 3D head
    // (the user's rule: the doctor's face for ALL staff, only the outfit
    // changes per role). The procedural face underneath stays as a fallback
    // in case the photo texture cannot load.
    const kochooGroup = new THREE.Group();
    kochooGroup.position.set(KOCHOO_HOME_X, 0, 0);
    scene.add(kochooGroup);

    // Kochoo's legs: proper semi-realistic human legs — long thigh and shin
    // hanging straight down from hips at 0.78, white shoes flat on the
    // floor (the old doll legs were permanently bent 90° at the knee, with
    // the thigh pointing forward even while "standing"). The pose system
    // (applyLegPose) swings the leg groups at the hip, bends the shin at
    // the knee while walking, and folds thigh horizontal / shin vertical
    // while seated. Leg segment lengths are kept in kLegSpec for the pose
    // system; children order MUST stay thigh, shin, shoe.
    const kLegSpec = { hipY: HIP_Y_KOCHOO, thighLen: 0.384, shinLen: 0.364, shoeZ: 0.03, seatDrop: SEAT_DROP_KOCHOO };
    const kLegL = new THREE.Group();
    kLegL.position.set(-0.105, HIP_Y_KOCHOO, 0);
    const kLegR = new THREE.Group();
    kLegR.position.set(0.105, HIP_Y_KOCHOO, 0);
    const kLegs = [kLegL, kLegR];
    for (const lg of kLegs) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 12, 18), kTrouserMat);
      thigh.position.set(0, -0.19, 0);
      lg.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 12, 18), kTrouserMat);
      shin.position.set(0, -0.57, 0);
      lg.add(shin);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), shoeWhiteMat);
      shoe.scale.set(0.9, 0.55, 1.4);
      shoe.position.set(0, -0.745, 0.03);
      lg.add(shoe);
      kochooGroup.add(lg);
    }

    const kochooTorso = new THREE.Group();
    kochooTorso.position.set(0, 0.62, 0);
    kochooGroup.add(kochooTorso);

    // Green scrubs torso under the open coat (swapped per role in
    // applyStaffRole: white for Lab/Pharmacy, navy for Reception/Admin).
    const kTorsoMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(makeChubbyTorsoGeometry(1.0), scrubsMat);
    kochooTorso.add(kTorsoMesh);

    // Open tailored AMC coat/jacket contoured cleanly outside torso (zero Z-fighting).
    // The jacket material is swapped per staff role in applyStaffRole():
    // white coat for the Doctor and Lab Technician, navy blazer/shirt for the
    // Receptionist and Admin, white coat + green apron for the Pharmacist.
    const kJacketSideMat = whiteCoatMat.clone();
    kJacketSideMat.side = THREE.DoubleSide;
    const kJacket = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(
      makeOpenJacketGeometry(1.0, 0.46),
      kJacketSideMat
    );
    kochooTorso.add(kJacket);

    // Soft jacket lapels framing the chest (material follows the jacket)
    const kLapels: THREE.Mesh[] = [];
    for (const sx of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.36, 8, 14), whiteCoatMat);
      lapel.position.set(sx * 0.135, 0.27, 0.272);
      lapel.rotation.z = sx * 0.06;
      kochooTorso.add(lapel);
      kLapels.push(lapel);
    }

    // Green pharmacist apron panel over the coat — visible only for the Pharmacist
    const kApron = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.02), amcGreenPlush);
    kApron.position.set(0, 0.26, 0.315);
    kApron.visible = false;
    kochooTorso.add(kApron);

    // AMC logo on the coat, exactly as in the approved photo — a round AMC
    // badge on the left chest and a pocket patch with a green cross and
    // "ABSAR MEDICAL CLINIC". Both sit proud of the coat surface (the old
    // small green box sat inside the torso and was never visible) and face
    // outward along the chest curve, big enough to read on the dashboard.
    // (The old buried badge is gone: it was inside the body, z 0.21, while
    // the coat front is at z ~0.26-0.31.)
    const kBadgeDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.062, 32),
      new THREE.MeshStandardMaterial({ map: makeAmcBadgeTexture(), transparent: true, roughness: 0.6 })
    );
    kBadgeDisc.position.set(0.16, 0.40, 0.278);
    kBadgeDisc.rotation.y = 0.54;
    kochooTorso.add(kBadgeDisc);
    const kPocketPatch = new THREE.Mesh(
      new THREE.PlaneGeometry(0.15, 0.085),
      new THREE.MeshStandardMaterial({ map: makeAmcPocketTexture(), transparent: true, roughness: 0.6 })
    );
    kPocketPatch.position.set(0.16, 0.24, 0.306);
    kPocketPatch.rotation.y = 0.50;
    kochooTorso.add(kPocketPatch);
    // A small AMC badge on the pharmacist's green apron (the apron covers
    // the coat badge and pocket patch) — visible only for the Pharmacist.
    const kApronBadge = new THREE.Mesh(
      new THREE.CircleGeometry(0.05, 32),
      new THREE.MeshStandardMaterial({ map: makeAmcBadgeTexture(), transparent: true, roughness: 0.6 })
    );
    kApronBadge.position.set(0, 0.34, 0.335);
    kApronBadge.visible = false;
    kochooTorso.add(kApronBadge);

    // Neck, so the head sits on a body like a person, not floating above the coat
    const kNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.12, 20), kochooFaceMat);
    kNeck.position.set(0, 0.55, 0.01);
    kochooTorso.add(kNeck);

    // Green scrubs showing through the open coat + a neat scrubs collar at
    // the neck (material follows the shirt per role in applyStaffRole).
    const kShirt = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.32, 0.02), shirtMat);
    kShirt.position.set(0, 0.30, 0.30);
    kochooTorso.add(kShirt);
    const kCollars: THREE.Mesh[] = [];
    for (const sx of [-1, 1]) {
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.015), shirtCollarMat);
      collar.position.set(sx * 0.075, 0.50, 0.26);
      collar.rotation.z = sx * 0.35;
      collar.rotation.x = -0.25;
      kochooTorso.add(collar);
      kCollars.push(collar);
    }

    // NO stethoscope in the default appearance (the user asked for none):
    // the neck stethoscope mesh is built but stays hidden for every role.
    // The stethoscope survives only as the hand-held chestpiece prop
    // (propMap.stethoscope) for the doctor animations that already use it
    // (026 listens with stethoscope, 027 places it around the neck).
    const kStethoGroup = new THREE.Group();
    kStethoGroup.visible = false;
    {
      const stethoMat = new THREE.MeshStandardMaterial({ color: 0x1d4e89, roughness: 0.35 });
      for (const sx of [-1, 1]) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.26, 12), stethoMat);
        tube.position.set(sx * 0.11, 0.40, 0.318);
        kStethoGroup.add(tube);
        const neckSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.10, 12), stethoMat);
        neckSeg.position.set(sx * 0.085, 0.545, 0.29);
        neckSeg.rotation.z = sx * 0.5;
        neckSeg.rotation.x = 0.3;
        kStethoGroup.add(neckSeg);
      }
      const bend = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 12, 24, Math.PI), stethoMat);
      bend.position.set(0, 0.27, 0.33);
      bend.rotation.z = Math.PI;
      kStethoGroup.add(bend);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.025, 20), metalMat);
      bell.rotation.x = Math.PI / 2;
      bell.position.set(0, 0.245, 0.34);
      kStethoGroup.add(bell);
    }
    kochooTorso.add(kStethoGroup);

    // Two-segment arms (upper arm + forearm with a natural elbow bend) so
    // the staff member can point, hold a chart and gesture like a person.
    // The pose system rotates the shoulder group; the forearm follows it.
    // Hands are skin, with a thumb and four segmented fingers (two capsule
    // segments each) instead of a ball with nubs, so pointing and holding
    // look human.
    const kSleeveMeshes: THREE.Mesh[] = [];
    function buildKochooArm(side: -1 | 1): { arm: THREE.Group; forearm: THREE.Group; hand: THREE.Mesh } {
      const arm = new THREE.Group();
      arm.position.set(side * 0.295, 0.43, 0.03);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.12, 12, 16), whiteCoatMat);
      upper.position.y = -0.10;
      arm.add(upper);
      kSleeveMeshes.push(upper);
      const forearm = new THREE.Group();
      forearm.position.set(0, -0.21, 0);
      forearm.rotation.x = -0.35; // relaxed natural elbow bend
      arm.add(forearm);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.047, 0.10, 12, 16), whiteCoatMat);
      fore.position.y = -0.09;
      forearm.add(fore);
      kSleeveMeshes.push(fore);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.013, 10, 18), creamPlushMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.15;
      forearm.add(cuff);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 14), kochooFaceMat);
      hand.scale.set(0.9, 1.1, 0.75);
      hand.position.set(0, -0.185, 0.02);
      forearm.add(hand);
      // Segmented fingers: a proximal and a distal capsule each, with a
      // slight curl, so the hand reads as a hand at any angle
      for (const fx of [-0.024, -0.008, 0.008, 0.024]) {
        const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.022, 6, 10), kochooFaceMat);
        seg1.position.set(fx, -0.225, 0.028);
        seg1.rotation.x = 0.12;
        forearm.add(seg1);
        const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.018, 6, 10), kochooFaceMat);
        seg2.position.set(fx, -0.248, 0.033);
        seg2.rotation.x = 0.3;
        forearm.add(seg2);
      }
      return { arm, forearm, hand };
    }

    const { arm: kochooLeftArm, forearm: kForearmL, hand: kHandL } = buildKochooArm(-1);
    kochooTorso.add(kochooLeftArm);
    const { arm: kochooRightArm, forearm: kForearmR, hand: kHandR } = buildKochooArm(1);
    // Thumb on the right hand, for pointing and holding things
    const kThumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.04, 8, 12), kochooFaceMat);
    kThumb.position.set(0.035, -0.155, 0.04);
    kThumb.rotation.z = -0.5;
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

    // KOCHOO Head: the doctor from the approved semi-realistic preview —
    // short curly dark hair, thick brows, trimmed beard, big friendly eyes,
    // a real smile. Semi-realistic proportions: head radius 0.13 (the old
    // doll head was 0.335, nearly a quarter of the whole figure). Every
    // head-local size and position below is the old one × ~0.39.
    // The head itself is skin (the photo's skin tone), not fluffy cream.
    const kochooHead = new THREE.Group();
    kochooHead.position.set(0, 0.74, 0.01);
    kochooTorso.add(kochooHead);

    // Round skin head (sphere, not a square box)
    const kHood = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R_KOCHOO, 48, 32), kochooFaceMat);
    kHood.scale.set(1.0, 0.92, 0.95);
    kochooHead.add(kHood);

    // Procedural cartoon face (cheeks, brows, nose, eyes, smile) — kept as
    // the fallback if the photo face texture cannot load. Hidden once the
    // photo face is on the head.
    const kProcFaceGroup = new THREE.Group();
    kochooHead.add(kProcFaceGroup);

    // NO headwear on anyone (the user asked for no topi, no headphones):
    // Kochoo's short dark curly hair is a cap over the top and back of the
    // head, like the doctor in the reference photo.
    const kShortHairGroup = new THREE.Group();
    kochooHead.add(kShortHairGroup);
    const kHairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.55),
      kochooHairMat
    );
    kHairCap.scale.set(1.0, 0.92, 0.95);
    kHairCap.position.set(0, 0.008, -0.006);
    kShortHairGroup.add(kHairCap);

    // The Receptionist's long dark hair: a back cap and two side locks down
    // past the shoulders — visible only when she is on duty.
    const kLongHairGroup = new THREE.Group();
    kLongHairGroup.visible = false;
    kochooHead.add(kLongHairGroup);
    const kLongBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.134, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
      kochooHairMat
    );
    kLongBack.scale.set(1.02, 1.05, 0.98);
    kLongBack.position.set(0, -0.008, -0.012);
    kLongHairGroup.add(kLongBack);
    for (const sx of [-1, 1]) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.12, 8, 14), kochooHairMat);
      lock.position.set(sx * 0.117, -0.07, 0.02);
      kLongHairGroup.add(lock);
    }

    // Short dark hair fringe at the hairline, and short side hair
    for (const [hx, hy, hz, rx] of [
      [-0.051, 0.051, 0.105, 0.25],
      [0, 0.057, 0.109, 0],
      [0.051, 0.051, 0.105, -0.25],
    ] as const) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.023, 14, 10), kochooHairMat);
      tuft.scale.set(1.2, 0.7, 0.6);
      tuft.position.set(hx, hy, hz);
      tuft.rotation.z = rx;
      kShortHairGroup.add(tuft);
    }
    for (const sx of [-1, 1]) {
      const sideHair = new THREE.Mesh(new THREE.SphereGeometry(0.021, 14, 10), kochooHairMat);
      sideHair.scale.set(0.6, 1.0, 0.7);
      sideHair.position.set(sx * 0.113, 0.023, 0.047);
      kShortHairGroup.add(sideHair);
      // Neat sideburn joining the hair to the beard
      const burn = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.023, 6, 10), kochooHairMat);
      burn.position.set(sx * 0.078, 0.0, 0.105);
      kShortHairGroup.add(burn);
    }

    // Neat trimmed beard + moustache, like the doctor in the photo: tidy jaw
    // beard, moustache above the smile, small soul patch below it. The
    // Doctor, Pharmacist and Admin wear it; the Receptionist and Lab
    // Technician do not.
    const kBeardGroup = new THREE.Group();
    kochooHead.add(kBeardGroup);
    {
      const chin = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 14), beardMat);
      chin.scale.set(1.05, 0.5, 0.55);
      chin.position.set(0, -0.072, 0.094);
      kBeardGroup.add(chin);
      for (const sx of [-1, 1]) {
        const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.039, 6, 10), beardMat);
        jaw.position.set(sx * 0.055, -0.039, 0.113);
        jaw.rotation.z = -sx * 0.5;
        kBeardGroup.add(jaw);
        const mo = new THREE.Mesh(new THREE.SphereGeometry(0.0086, 12, 10), beardMat);
        mo.scale.set(1.3, 0.5, 0.45);
        mo.position.set(sx * 0.011, -0.003, 0.131);
        kBeardGroup.add(mo);
      }
      const soul = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), beardMat);
      soul.scale.set(1, 1.2, 0.45);
      soul.position.set(0, -0.041, 0.127);
      kBeardGroup.add(soul);
    }

    // (No headphones: the visual check found the big over-ear headphones
    // were the single most robot-like feature. The doctor's photo has none.)

    // Subtle soft coral cheek ovals flush on face inset
    for (const sx of [-0.053, 0.053]) {
      const ch = new THREE.Mesh(new THREE.SphereGeometry(0.016, 16, 12), softCheekMat);
      ch.scale.set(1.25, 0.72, 0.22);
      ch.position.set(sx, -0.02, 0.123);
      kProcFaceGroup.add(ch);
    }

    // Eyebrows — they give Kochoo a face that can look focused, kind or surprised
    for (const sx of [-1, 1]) {
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.021, 6, 12), eyebrowMat);
      brow.position.set(sx * 0.034, 0.045, 0.123);
      brow.rotation.z = Math.PI / 2 - sx * 0.12;
      kProcFaceGroup.add(brow);
    }

    // Small soft nose between the eyes and the smile
    const kNose = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 10), kochooFaceMat);
    kNose.scale.set(0.9, 1.15, 0.7);
    kNose.position.set(0, -0.004, 0.131);
    kProcFaceGroup.add(kNose);

    // Big friendly glossy eyes with a bright shine (animated smoothly by scale — zero Z-fighting!)
    const kochooEyeGroups: THREE.Group[] = [];
    for (const sx of [-0.034, 0.034]) {
      const eg = new THREE.Group();
      eg.position.set(sx, 0.014, 0.123);

      const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.0175, 18, 14), buttonEyeMat);
      eyeBall.scale.set(0.88, 1.15, 0.55);
      eg.add(eyeBall);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 8), eyeSpecMat);
      shine.position.set(0.005, 0.007, 0.009);
      eg.add(shine);

      kProcFaceGroup.add(eg);
      kochooEyeGroups.push(eg);
    }

    // Warm gentle smile right between the eyes
    const kochooSmile = new THREE.Mesh(new THREE.TorusGeometry(0.0144, 0.0035, 10, 20, Math.PI), kSmileMat);
    kochooSmile.position.set(0, -0.018, 0.125);
    kochooSmile.rotation.z = Math.PI;
    kProcFaceGroup.add(kochooSmile);

    const kochooOpenMouth = new THREE.Mesh(new THREE.SphereGeometry(0.0094, 14, 12), mouthCoralMat);
    kochooOpenMouth.scale.set(1.0, 1.25, 0.5);
    kochooOpenMouth.position.set(0, -0.021, 0.125);
    kochooOpenMouth.visible = false;
    kochooHead.add(kochooOpenMouth);

    // THE DOCTOR'S FACE FROM THE APPROVED PHOTO, on the 3D head: the
    // oval-masked face photo is painted on a curved cap that hugs the
    // front of the head sphere (same curve as the head, so it is a face on
    // a real 3D head — not a flat card). The cap angles were solved from
    // the photo itself: nose at head-centre height, mouth just below it,
    // chin low on the sphere, eyes 0.17 apart. The 3D hair cap stays
    // behind it for the side/back silhouette. When the texture has loaded,
    // the procedural face above hides; if it fails, the procedural face
    // stays (so the character never has a blank head).
    const kFaceCapSpec: FaceCapSpec = {
      radius: HEAD_R_KOCHOO + 0.003,
      phiStart: Math.PI / 2 - 0.835,
      phiLength: 1.67,
      thetaStart: 0.70,
      thetaLength: 1.68,
    };
    const kFaceCapMat = new THREE.MeshStandardMaterial({
      transparent: true,
      roughness: 0.75,
      depthWrite: false,
    });
    const kFaceCap = new THREE.Mesh(
      new THREE.SphereGeometry(
        kFaceCapSpec.radius,
        48,
        32,
        kFaceCapSpec.phiStart,
        kFaceCapSpec.phiLength,
        kFaceCapSpec.thetaStart,
        kFaceCapSpec.thetaLength
      ),
      kFaceCapMat
    );
    kFaceCap.scale.set(1.0, 0.92, 0.95);
    kFaceCap.renderOrder = 2;
    kochooHead.add(kFaceCap);

    // Skin-tone eyelids over the painted eyes, so the photo face still
    // blinks, squints and winks: each lid is a disc anchored at the top
    // edge of its painted eye; scaleY 0 is open, 1 is closed.
    const kLidGroup = new THREE.Group();
    kochooHead.add(kLidGroup);
    const kLids: THREE.Mesh[] = [];
    for (const [fx, fy] of [
      [0.35, 0.395],
      [0.65, 0.395],
    ] as const) {
      const { position, normal } = faceCapPointHead(kFaceCapSpec, { x: 1.0, y: 0.92, z: 0.95 }, fx, fy);
      const lid = new THREE.Mesh(new THREE.CircleGeometry(0.021, 24), kochooFaceMat);
      lid.position.copy(position).addScaledVector(normal, 0.004);
      lid.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      lid.scale.y = 0;
      kLidGroup.add(lid);
      kLids.push(lid);
    }
    kLidGroup.visible = false;

    let kochooFaceLoaded = false;
    let kochooCapMode = false;
    function placeKochooMouth() {
      if (kochooCapMode) {
        const { position, normal } = faceCapPointHead(kFaceCapSpec, { x: 1.0, y: 0.92, z: 0.95 }, 0.5, 0.65);
        kochooOpenMouth.position.copy(position).addScaledVector(normal, 0.006);
        kochooOpenMouth.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      } else {
        kochooOpenMouth.quaternion.identity();
        kochooOpenMouth.position.set(0, -0.021, 0.125);
      }
    }
    // The doctor's face for ALL staff: the cap never swaps with the role,
    // only the outfit does — so the mode only depends on the texture.
    function updateKochooFaceMode() {
      kochooCapMode = kochooFaceLoaded;
      kFaceCap.visible = kochooCapMode;
      kLidGroup.visible = kochooCapMode;
      kProcFaceGroup.visible = !kochooCapMode;
      placeKochooMouth();
    }
    // Face from the B2 /api/photo URL first, embedded data URI as
    // fallback — see loadFaceTexture above.
    loadFaceTexture(KOCHOO_FACE_URL, KOCHOO_FACE_DATA_URI, kFaceCapMat, () => {
      kochooFaceLoaded = true;
      updateKochooFaceMode();
    });

    // Lab safety goggles — visible only when the Lab Technician is on duty
    const kGogglesGroup = new THREE.Group();
    kGogglesGroup.visible = false;
    {
      const gogMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.25, roughness: 0.1 });
      const frMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      for (const sx of [-0.037, 0.037]) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.049, 0.035, 0.006), gogMat);
        lens.position.set(sx, 0.012, 0.138);
        kGogglesGroup.add(lens);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0035, 8, 20), frMat);
        rim.position.set(sx, 0.012, 0.14);
        kGogglesGroup.add(rim);
      }
    }
    kochooHead.add(kGogglesGroup);

    kochooGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    // ================= THE STAFF MEMBER ON DUTY IS A REAL MOVEABLE 3D FIGURE =================
    // NO photo cards, NO framed busts: the articulated 3D figure built
    // above IS the character — head, neck, torso, two-segment arms with hands
    // and fingers, two-segment legs with feet. applyStaffRole() swaps the
    // outfit, goggles, stethoscope, AMC logo and hand material for whoever
    // is on duty — the FACE never changes (the doctor's face for all staff,
    // the user's rule) — and animate() calls it live whenever the Visit
    // Story step changes the staff member: no scene rebuild.
    function applyStaffRole(role: StaffRoleId) {
      const isDoctor = role === "doctor";
      const isLab = role === "labtech";
      const isPharmacist = role === "pharmacist";
      const isNavy = role === "receptionist" || role === "admin";
      const jacketMat = isNavy ? amcNavyMat : whiteCoatMat;
      jacketMat.side = THREE.DoubleSide;
      kJacket.material = jacketMat;
      for (const lapel of kLapels) lapel.material = jacketMat;
      for (const sleeve of kSleeveMeshes) sleeve.material = jacketMat;
      // Torso under the coat + shirt showing through it: green AMC scrubs
      // for Doctor/Lab/Pharmacy, white shirt under the navy blazer/shirt
      // for Receptionist/Admin.
      kTorsoMesh.material = isNavy ? amcNavyMat : scrubsMat;
      kShirt.material = isNavy ? whiteShirtMat : scrubsMat;
      for (const collar of kCollars) collar.material = isNavy ? whiteShirtMat : scrubsMat;
      // Trousers: green scrub pants for the Doctor, white for Lab/Pharmacy,
      // navy for Receptionist/Admin.
      kTrouserMat.color.setHex(isDoctor ? 0x087b59 : isNavy ? 0x15324b : 0xf8fafc);
      kApron.visible = isPharmacist;
      // NO stethoscope in the default appearance, for ANY role — it lives
      // only as the hand-held prop for doctor animations 026/027.
      kStethoGroup.visible = false;
      // THE DOCTOR'S FACE FOR ALL STAFF (the user's rule): same short
      // curly hair and trimmed beard for every role — only the outfit and
      // props change. The long hair is gone; there is no separate
      // receptionist face any more.
      kBeardGroup.visible = true;
      kShortHairGroup.visible = true;
      kLongHairGroup.visible = false;
      // AMC logo: coat badge + pocket patch for every role except the
      // Pharmacist, whose apron covers them — the apron carries its own
      // badge instead.
      kBadgeDisc.visible = !isPharmacist;
      kPocketPatch.visible = !isPharmacist;
      kApronBadge.visible = isPharmacist;
      kGogglesGroup.visible = isLab;
      const handMat = isLab ? gloveMat : kochooFaceMat;
      kHandL.material = handMat;
      kHandR.material = handMat;
      kThumb.material = handMat;
      updateKochooFaceMode();
    }
    let currentStaffRole: StaffRoleId | null = null;

    // ================= CHARACTER 2: POCHOO THE PATIENT =================
    // A real moveable 3D figure too — wavy hair, thick brows, big brown
    // eyes, full beard, light-blue shalwar kameez, brown khussa shoes,
    // two-segment arms with segmented fingers and two-segment legs that
    // step and sit.
    // His FACE is his own face from the approved semi-realistic preview,
    // painted as a curved cap on the 3D head (different from the staff
    // face — he is the patient, not staff). The procedural face stays as
    // a fallback.
    const pochooGroup = new THREE.Group();
    pochooGroup.position.set(POCHOO_HOME_X, 0, 0.04);
    scene.add(pochooGroup);

    // Pochoo's legs: matching light-blue loose shalwar trousers, brown
    // khussa shoes flat on the floor (the old cream trousers + white-soled
    // sneakers are gone). Same vertical hanging-leg build as Kochoo, a
    // touch shorter; children order MUST stay thigh, shin, shoe.
    const pLegSpec = { hipY: HIP_Y_POCHOO, thighLen: 0.37, shinLen: 0.356, shoeZ: 0.045, seatDrop: SEAT_DROP_POCHOO };
    const pLegL = new THREE.Group();
    pLegL.position.set(-0.10, HIP_Y_POCHOO, 0);
    const pLegR = new THREE.Group();
    pLegR.position.set(0.10, HIP_Y_POCHOO, 0);
    const pLegs = [pLegL, pLegR];
    for (const lg of pLegs) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 12, 16), kurtaMat);
      thigh.position.set(0, -0.18, 0);
      lg.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.22, 12, 16), kurtaMat);
      shin.position.set(0, -0.54, 0);
      lg.add(shin);
      // Brown khussa: flat slip-on shoe with a slightly pointed toe
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), shoeBrownMat);
      shoe.scale.set(0.9, 0.5, 1.45);
      shoe.position.set(0, -0.705, 0.045);
      lg.add(shoe);
      pochooGroup.add(lg);
    }

    const pochooTorso = new THREE.Group();
    pochooTorso.position.set(0, 0.60, -0.02);
    pochooGroup.add(pochooTorso);

    // Light-blue kurta, like the reference person's shalwar kameez — everyday
    // patient clothes, not a doctor's coat, not a robot suit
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
    const pNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.053, 0.11, 20), pochooSkinMat);
    pNeck.position.set(0, 0.53, 0.01);
    pochooTorso.add(pNeck);

    // Two-segment arms in kurta sleeves, with skin hands, segmented fingers
    // and a natural elbow bend
    function buildPochooArm(side: -1 | 1): THREE.Group {
      const arm = new THREE.Group();
      arm.position.set(side * 0.27, 0.41, 0.02);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.12, 12, 16), kurtaMat);
      upper.position.y = -0.10;
      arm.add(upper);
      const forearm = new THREE.Group();
      forearm.position.set(0, -0.21, 0);
      forearm.rotation.x = -0.3;
      arm.add(forearm);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.10, 12, 16), kurtaMat);
      fore.position.y = -0.09;
      forearm.add(fore);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 14), pochooSkinMat);
      hand.scale.set(0.9, 1.1, 0.75);
      hand.position.set(0, -0.185, 0.02);
      forearm.add(hand);
      // Segmented fingers: proximal + distal capsules with a slight curl
      for (const fx of [-0.022, -0.007, 0.007, 0.022]) {
        const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.02, 6, 10), pochooSkinMat);
        seg1.position.set(fx, -0.222, 0.028);
        seg1.rotation.x = 0.12;
        forearm.add(seg1);
        const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065, 0.016, 6, 10), pochooSkinMat);
        seg2.position.set(fx, -0.243, 0.033);
        seg2.rotation.x = 0.3;
        forearm.add(seg2);
      }
      return arm;
    }
    const pochooLeftArm = buildPochooArm(-1);
    pochooTorso.add(pochooLeftArm);
    const pochooRightArm = buildPochooArm(1);
    pochooTorso.add(pochooRightArm);

    // POCHOO Head: the reference person's face — light warm skin, dark wavy
    // side-swept hair, thick cheeky brows, big brown eyes, full beard,
    // a real smile (no headphones — removed). Semi-realistic head radius
    // 0.125 (old doll head was 0.32); every head-local size/position below
    // is the old one × ~0.39.
    const pochooHead = new THREE.Group();
    pochooHead.position.set(0, 0.72, 0.02);
    pochooTorso.add(pochooHead);

    // Warm round skin head (sphere, soft and cuddly like the video mascots)
    const pHead = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R_POCHOO, 48, 32), pochooSkinMat);
    pHead.scale.set(1.0, 0.92, 0.95);
    pochooHead.add(pHead);

    // Procedural cartoon face — fallback if the photo face cannot load.
    const pProcFaceGroup = new THREE.Group();
    pochooHead.add(pProcFaceGroup);

    // Dark wavy hair, swept to one side like the reference person: a cap over
    // the top and back, plus soft wave tufts sweeping across the forehead and
    // one fringe lock falling down over the forehead on the right side
    const pHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.127, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
      pochooHairMat
    );
    pHair.scale.set(1.0, 0.92, 0.95);
    pHair.position.set(0, 0.008, -0.006);
    pochooHead.add(pHair);
    for (const [tx, ty, tz, rz, s] of [
      [-0.047, 0.098, 0.031, 0.35, 1.0],
      [0.0, 0.109, 0.027, 0.15, 1.1],
      [0.051, 0.098, 0.027, -0.2, 1.05],
      [0.09, 0.066, 0.023, -0.45, 0.9],
    ] as const) {
      const wave = new THREE.Mesh(new THREE.SphereGeometry(0.037, 16, 12), pochooHairMat);
      wave.scale.set(1.3 * s, 0.6 * s, 1.0 * s);
      wave.position.set(tx, ty, tz);
      wave.rotation.z = rz;
      pochooHead.add(wave);
    }
    // Fringe lock falling over the forehead, like the reference person's hair
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.027, 14, 10), pochooHairMat);
    fringe.scale.set(1.0, 1.5, 0.5);
    fringe.position.set(0.066, 0.035, 0.101);
    fringe.rotation.z = -0.3;
    pochooHead.add(fringe);

    // (No headphones for Pochoo either: the user wants him to look like the
    // photo person, not a headset robot. His photo has none.)

    // Big dark brown eyes with a bright shine, like the reference person
    const pochooEyeGroups: THREE.Group[] = [];
    for (const sx of [-0.033, 0.033]) {
      const eg = new THREE.Group();
      eg.position.set(sx, 0.012, 0.113);
      const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.018, 18, 14), pochooEyeMat);
      eyeBall.scale.set(0.88, 1.15, 0.55);
      eg.add(eyeBall);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.005, 10, 8), eyeSpecMat);
      shine.position.set(0.005, 0.007, 0.009);
      eg.add(shine);
      pProcFaceGroup.add(eg);
      pochooEyeGroups.push(eg);
    }

    // Thick brows like the reference person, one cheekily raised higher than
    // the other — the mischievous look. (Worried inner lift is gone; he is
    // playful now, worried only when the doctor orders him.)
    for (const sx of [-1, 1]) {
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.023, 6, 12), eyebrowMat);
      brow.position.set(sx * 0.032, sx === -1 ? 0.045 : 0.039, 0.111);
      brow.rotation.z = Math.PI / 2 + sx * 0.12;
      pProcFaceGroup.add(brow);
    }

    // Small nose and soft cheeks
    const pNose = new THREE.Mesh(new THREE.SphereGeometry(0.0074, 12, 10), pochooSkinMat);
    pNose.scale.set(0.9, 1.15, 0.7);
    pNose.position.set(0, -0.005, 0.119);
    pProcFaceGroup.add(pNose);
    for (const sx of [-0.049, 0.049]) {
      const ch = new THREE.Mesh(new THREE.SphereGeometry(0.015, 16, 12), softCheekMat);
      ch.scale.set(1.25, 0.72, 0.22);
      ch.position.set(sx, -0.02, 0.111);
      pProcFaceGroup.add(ch);
    }

    // Pochoo's full beard + moustache with a soul patch, like the reference
    // person — a touch fuller and wavier than Kochoo's neat doctor beard
    {
      const chin = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 14), beardMat);
      chin.scale.set(1.05, 0.55, 0.6);
      chin.position.set(0, -0.074, 0.07);
      pProcFaceGroup.add(chin);
      for (const sx of [-1, 1]) {
        const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.043, 6, 10), beardMat);
        jaw.position.set(sx * 0.059, -0.039, 0.105);
        jaw.rotation.z = -sx * 0.5;
        pProcFaceGroup.add(jaw);
        const mo = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 10), beardMat);
        mo.scale.set(1.35, 0.5, 0.45);
        mo.position.set(sx * 0.011, -0.004, 0.119);
        pProcFaceGroup.add(mo);
        // Sideburn joining the wavy hair to the beard
        const burn = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.031, 6, 10), pochooHairMat);
        burn.position.set(sx * 0.105, 0.008, 0.055);
        pProcFaceGroup.add(burn);
      }
      const soul = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), beardMat);
      soul.scale.set(1, 1.3, 0.45);
      soul.position.set(0, -0.039, 0.113);
      pProcFaceGroup.add(soul);
    }

    // A real smile, plus an open mouth for laughing and surprised "O" moments
    const pochooSmile = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.003, 10, 20, Math.PI), kSmileMat);
    pochooSmile.position.set(0, -0.018, 0.117);
    pochooSmile.rotation.z = Math.PI;
    pProcFaceGroup.add(pochooSmile);
    const pochooOpenMouth = new THREE.Mesh(new THREE.SphereGeometry(0.0086, 14, 12), mouthCoralMat);
    pochooOpenMouth.scale.set(1.0, 1.25, 0.5);
    pochooOpenMouth.position.set(0, -0.021, 0.117);
    pochooOpenMouth.visible = false;
    pochooHead.add(pochooOpenMouth);

    // THE PATIENT'S FACE FROM THE APPROVED PHOTO, on the 3D head: the
    // oval-masked face photo painted on a curved cap hugging the front of
    // the head sphere — same technique as Kochoo, with Pochoo's own angles
    // (nose at head-centre height, mouth just below, chin low). His face
    // stays HIS OWN — different from the staff face.
    const pFaceCapSpec: FaceCapSpec = {
      radius: HEAD_R_POCHOO + 0.007,
      phiStart: Math.PI / 2 - 0.835,
      phiLength: 1.67,
      thetaStart: 0.546,
      thetaLength: 1.83,
    };
    const pFaceCapMat = new THREE.MeshStandardMaterial({
      transparent: true,
      roughness: 0.75,
      depthWrite: false,
    });
    const pFaceCap = new THREE.Mesh(
      new THREE.SphereGeometry(
        pFaceCapSpec.radius,
        48,
        32,
        pFaceCapSpec.phiStart,
        pFaceCapSpec.phiLength,
        pFaceCapSpec.thetaStart,
        pFaceCapSpec.thetaLength
      ),
      pFaceCapMat
    );
    pFaceCap.scale.set(1.0, 0.92, 0.95);
    pFaceCap.renderOrder = 2;
    pochooHead.add(pFaceCap);

    // Skin-tone eyelids over the painted eyes, so Pochoo's photo face
    // still blinks, squints and winks.
    const pLidGroup = new THREE.Group();
    pochooHead.add(pLidGroup);
    const pLids: THREE.Mesh[] = [];
    for (const [fx, fy] of [
      [0.33, 0.435],
      [0.65, 0.425],
    ] as const) {
      const { position, normal } = faceCapPointHead(pFaceCapSpec, { x: 1.0, y: 0.92, z: 0.95 }, fx, fy);
      const lid = new THREE.Mesh(new THREE.CircleGeometry(0.02, 24), pochooSkinMat);
      lid.position.copy(position).addScaledVector(normal, 0.004);
      lid.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      lid.scale.y = 0;
      pLidGroup.add(lid);
      pLids.push(lid);
    }
    pLidGroup.visible = false;

    let pochooFaceLoaded = false;
    let pochooCapMode = false;
    function placePochooMouth() {
      if (pochooCapMode) {
        const { position, normal } = faceCapPointHead(pFaceCapSpec, { x: 1.0, y: 0.92, z: 0.95 }, 0.49, 0.68);
        pochooOpenMouth.position.copy(position).addScaledVector(normal, 0.006);
        pochooOpenMouth.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      } else {
        pochooOpenMouth.quaternion.identity();
        pochooOpenMouth.position.set(0, -0.021, 0.117);
      }
    }
    function updatePochooFaceMode() {
      pochooCapMode = pochooFaceLoaded;
      pFaceCap.visible = pochooCapMode;
      pLidGroup.visible = pochooCapMode;
      pProcFaceGroup.visible = !pochooCapMode;
      placePochooMouth();
    }
    // Face from the B2 /api/photo URL first, embedded data URI as
    // fallback — see loadFaceTexture above.
    loadFaceTexture(POCHOO_FACE_URL, POCHOO_FACE_DATA_URI, pFaceCapMat, () => {
      pochooFaceLoaded = true;
      updatePochooFaceMode();
    });

    pochooGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    // ================= POCHOO IS A REAL MOVEABLE 3D FIGURE TOO =================
    // NO photo plane, NO cutout, NO framed bust: the articulated 3D body
    // built above IS Pochoo — wavy hair, thick brows, big brown eyes,
    // full beard, light-blue shalwar kameez, brown khussa shoes, two-segment
    // arms with segmented fingers and two-segment legs that step and sit.
    // His face is his own face from the approved semi-realistic preview,
    // painted on the 3D head. He walks, runs, taps shoulders and sits on
    // the exam chair with his own body.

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
      // In photo-face mode the open mouth overlays the painted smile, so
      // it is bigger; in procedural-fallback mode it keeps its old size.
      const base = kochooCapMode ? { x: 2.0, y: 2.2, z: 0.6 } : { x: 1.0, y: 1.25, z: 0.5 };
      if (mExpr === "openLaugh" || mExpr === "surprisedO" || mExpr === "yawn") {
        kochooOpenMouth.visible = true;
        kochooSmile.visible = false;
        kochooOpenMouth.scale.set(
          mExpr === "openLaugh" ? base.x * 1.2 : base.x * 0.9,
          mExpr === "yawn" ? base.y * 1.35 : base.y * 1.05,
          base.z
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
      // In photo-face mode the open mouth overlays the painted smile, so
      // it is bigger; in procedural-fallback mode it keeps its old size.
      const base = pochooCapMode ? { x: 2.0, y: 2.2, z: 0.6 } : { x: 1.0, y: 1.25, z: 0.5 };
      if (mExpr === "openLaugh" || mExpr === "surprisedO" || mExpr === "yawn") {
        pochooOpenMouth.visible = true;
        pochooSmile.visible = false;
        pochooOpenMouth.scale.set(
          mExpr === "openLaugh" ? base.x * 1.2 : base.x * 0.9,
          mExpr === "yawn" ? base.y * 1.35 : base.y * 1.05,
          base.z
        );
      } else {
        pochooOpenMouth.visible = false;
        pochooSmile.visible = true;
        const sy = mExpr === "grin" ? 1.25 : mExpr === "funny" ? 0.7 : mExpr === "calm" ? 0.5 : 1.0;
        pochooSmile.scale.set(1, sy, 1);
      }
    }

    // Leg segment lengths per character, so the pose system can place knees
    // and feet exactly (thighLen/shinLen are the full capsule lengths).
    interface LegSpec {
      hipY: number;
      thighLen: number;
      shinLen: number;
      shoeZ: number;
      seatDrop: number;
    }

    // Eased skeletal-style leg pose. Standing/walking: legs hang straight
    // down from the hip; the hip joint swings the leg (left and right legs
    // opposite phases) and the knee bends as the leg lifts and swings
    // forward, so the step reads as a real step. Sitting: the thigh folds
    // to horizontal, the shin hangs vertical, and the foot rests flat on
    // the floor under the knee. All values ease toward their targets, so
    // stand/sit transitions blend instead of snapping. Leg children order
    // is thigh, shin, shoe (see the leg builders above).
    function applyLegPose(legs: THREE.Group[], pose: CharacterPose, t: number, spec: LegSpec) {
      const stride = pose.walkStride;
      const k = 0.22;
      const seatedHipY = spec.hipY - spec.seatDrop;
      legs.forEach((lg, idx) => {
        const phase = t * 11 * stride + idx * Math.PI;
        const thigh = lg.children[0] as THREE.Mesh;
        const shin = lg.children[1] as THREE.Mesh;
        const shoe = lg.children[2] as THREE.Mesh;
        if (pose.seated) {
          lg.rotation.x += (0 - lg.rotation.x) * k;
          thigh.rotation.x += (Math.PI / 2 - thigh.rotation.x) * k;
          thigh.position.y += (-0.03 - thigh.position.y) * k;
          thigh.position.z += (spec.thighLen / 2 - thigh.position.z) * k;
          shin.rotation.x += (0 - shin.rotation.x) * k;
          shin.position.y += (-0.03 - spec.shinLen / 2 - shin.position.y) * k;
          shin.position.z += (spec.thighLen - shin.position.z) * k;
          shoe.position.y += (-(seatedHipY - 0.035) - shoe.position.y) * k;
          shoe.position.z += (spec.thighLen + 0.02 - shoe.position.z) * k;
        } else {
          // Forward swing is negative hip rotation (foot moves +Z); the
          // knee bends most as the leg lifts through mid-swing and is
          // straight again as it plants behind — no sliding, no stiff
          // pendulum legs.
          const swing = stride > 0 ? -Math.sin(phase) * 0.5 : 0;
          lg.rotation.x += (swing - lg.rotation.x) * k;
          thigh.rotation.x += (0 - thigh.rotation.x) * k;
          thigh.position.y += (-spec.thighLen / 2 - thigh.position.y) * k;
          thigh.position.z += (0 - thigh.position.z) * k;
          const knee = stride > 0 ? Math.max(0, Math.sin(phase + 0.9)) * 0.6 : 0;
          shin.rotation.x += (knee - shin.rotation.x) * k;
          shin.position.y += (-(spec.thighLen + spec.shinLen / 2) - shin.position.y) * k;
          shin.position.z += (0 - shin.position.z) * k;
          shoe.position.y += (-(spec.hipY - 0.037) - shoe.position.y) * k;
          shoe.position.z += (spec.shoeZ - shoe.position.z) * k;
        }
      });
    }

    // Numeric pose lerp for the 250 ms crossfade between animations: every
    // numeric field (positions, rotations, stride, seated is boolean so it
    // follows the target) blends; eye/mouth/thumbUp come from the target.
    function lerpPose(a: CharacterPose, b: CharacterPose, w: number): CharacterPose {
      const out: CharacterPose = { ...b };
      (Object.keys(b) as (keyof CharacterPose)[]).forEach((key) => {
        const bv = b[key];
        const av = a[key];
        if (typeof bv === "number" && typeof av === "number") {
          (out as unknown as Record<string, number>)[key] = av + (bv - av) * w;
        }
      });
      return out;
    }

    const projVec = new THREE.Vector3();
    let rafId = 0;
    const startMs = performance.now();

    // 250 ms crossfade between animations: when the animation id changes,
    // the poses ease from the last applied pose to the new animation's
    // poses instead of snapping (the per-frame lerps below smooth motion
    // within one animation; this handles the switch itself).
    let prevAnimId = stateRef.current.activeAnimId;
    let blendFromKp: CharacterPose | null = null;
    let blendFromPp: CharacterPose | null = null;
    let blendStartMs = 0;
    let lastEffKp: CharacterPose | null = null;
    let lastEffPp: CharacterPose | null = null;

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

      // Crossfade on animation switch (~250 ms, eased).
      let kp = frame.kochoo;
      let pp = frame.pochoo;
      if (st.activeAnimId !== prevAnimId) {
        blendFromKp = lastEffKp;
        blendFromPp = lastEffPp;
        blendStartMs = nowMs;
        prevAnimId = st.activeAnimId;
      }
      if (blendFromKp && blendFromPp) {
        const bw = Math.min(1, (nowMs - blendStartMs) / 250);
        if (bw >= 1) {
          blendFromKp = null;
          blendFromPp = null;
        } else {
          const e = bw * bw * (3 - 2 * bw);
          kp = lerpPose(blendFromKp, frame.kochoo, e);
          pp = lerpPose(blendFromPp, frame.pochoo, e);
        }
      }
      lastEffKp = kp;
      lastEffPp = pp;
      const d = st.dragOffsets;

      // Swap the staff member's outfit live when the portal or the Visit
      // Story step changes who is on duty — no scene rebuild, just the
      // outfit, hair, beard, goggles and tools of the real 3D figure.
      if (st.staffRole !== currentStaffRole) {
        currentStaffRole = st.staffRole;
        applyStaffRole(st.staffRole);
      }

      // The staff member holds what the animation says: the clipboard, pen,
      // tablet, test tube or medicine box appears in their right hand, and
      // disappears again when the animation ends.
      for (const [key, obj] of Object.entries(propMap)) {
        obj.visible = frame.prop === key;
      }
      kThumb.visible = Boolean(kp.thumbUp) || kp.rightArmX < -1.2;

      starBall.position.y = 0.18 + Math.abs(Math.sin(t * 2.5)) * 0.05;
      hideStar.rotation.y = t * 1.4;
      hidePropGroup.scale.setScalar(frame.showHideProp ? 1.06 : 1.0);

      // Smooth Pose Blending for KOCHOO — plus a small walk bob with real
      // weight: the body rises and falls a little with each step instead of
      // gliding flat like a toy. A seated character's whole group drops by
      // the seat drop, so their hips rest on the chair (standing hip 0.78,
      // seated hip 0.44) instead of floating at standing height.
      const kBob = kp.walkStride > 0 ? Math.abs(Math.sin(t * 11 * kp.walkStride)) * 0.035 : 0;
      kochooGroup.position.x += (KOCHOO_HOME_X + kp.x + d.kx - kochooGroup.position.x) * 0.18;
      kochooGroup.position.y += (kp.y + d.ky + kBob - (kp.seated ? SEAT_DROP_KOCHOO : 0) - kochooGroup.position.y) * 0.2;
      kochooGroup.position.z += (kp.z - kochooGroup.position.z) * 0.18;
      kochooGroup.rotation.y += (kp.rotY - kochooGroup.rotation.y) * 0.18;

      kochooTorso.rotation.x += (kp.torsoRotX - kochooTorso.rotation.x) * 0.18;
      kochooTorso.rotation.z += (kp.torsoRotZ - kochooTorso.rotation.z) * 0.18;
      kochooTorso.scale.y = 1 + Math.sin(t * 2.6) * 0.015;

      kochooHead.rotation.x += (kp.headRotX - kochooHead.rotation.x) * 0.2;
      kochooHead.rotation.y += (kp.headRotY - kochooHead.rotation.y) * 0.2;
      kochooHead.rotation.z += (kp.headRotZ - kochooHead.rotation.z) * 0.2;

      // Gait arm swing, driven by the same stride phase as the legs: the
      // arms swing opposite to the same-side leg (left arm back when the
      // left leg steps forward), so walk/run reads as one connected gait.
      // Step frequency 11 rad/s per unit stride with a ~0.5 rad hip swing
      // and ~0.78 legs gives ~0.75 m steps at ~1.75 steps/s ≈ 1.3 m/s,
      // matching the walk paths' travel speed, so the feet do not slide.
      const kArmSwing = kp.walkStride > 0 ? Math.sin(t * 11 * kp.walkStride) * 0.45 : 0;
      kochooLeftArm.rotation.x += (kp.leftArmX + kArmSwing - kochooLeftArm.rotation.x) * 0.22;
      kochooLeftArm.rotation.z += (kp.leftArmZ - kochooLeftArm.rotation.z) * 0.22;
      kochooRightArm.rotation.x += (kp.rightArmX - kArmSwing - kochooRightArm.rotation.x) * 0.22;
      kochooRightArm.rotation.z += (kp.rightArmZ - kochooRightArm.rotation.z) * 0.22;

      applyLegPose(kLegs, kp, t, kLegSpec);

      const kEyeSY = eyeScaleYForExpr(kp.eye, t, 1.0);
      kochooEyeGroups.forEach((eg, i) => {
        const tgt = kp.eye === "wink" && i === 0 ? 1.0 : kEyeSY;
        eg.scale.y += (tgt - eg.scale.y) * 0.28;
        eg.scale.x += ((kp.eye === "wide" ? 1.18 : 1.0) - eg.scale.x) * 0.25;
      });
      // The photo face blinks with its skin-tone lids: lid 0 is open,
      // 1 is closed (the inverse of the eye scale above).
      kLids.forEach((lid, i) => {
        const eyeSY = kp.eye === "wink" && i === 0 ? 1.0 : kEyeSY;
        const tgt = Math.max(0, Math.min(1, 1 - eyeSY));
        lid.scale.y += (tgt - lid.scale.y) * 0.3;
      });
      applyKochooMouth(kp.mouth);

      // Smooth Pose Blending for POCHOO — same walk bob with weight as Kochoo
      const pBob = pp.walkStride > 0 ? Math.abs(Math.sin(t * 11 * pp.walkStride + 0.5)) * 0.035 : 0;
      pochooGroup.position.x += (POCHOO_HOME_X + pp.x + d.px - pochooGroup.position.x) * 0.16;
      pochooGroup.position.y += (pp.y + d.py + pBob - (pp.seated ? SEAT_DROP_POCHOO : 0) - pochooGroup.position.y) * 0.2;
      pochooGroup.position.z += ((0.04 + pp.z) - pochooGroup.position.z) * 0.16;
      pochooGroup.rotation.y += (pp.rotY - pochooGroup.rotation.y) * 0.16;

      pochooTorso.rotation.x += (pp.torsoRotX - pochooTorso.rotation.x) * 0.16;
      pochooTorso.rotation.z += (pp.torsoRotZ - pochooTorso.rotation.z) * 0.16;
      pochooTorso.scale.y = 1 + Math.sin(t * 1.8 + 1.0) * 0.013;

      pochooHead.rotation.x += (pp.headRotX - pochooHead.rotation.x) * 0.18;
      pochooHead.rotation.y += (pp.headRotY - pochooHead.rotation.y) * 0.18;
      pochooHead.rotation.z += (pp.headRotZ - pochooHead.rotation.z) * 0.18;

      // Same stride-phase arm swing as Kochoo, opposite to the same-side leg.
      const pArmSwing = pp.walkStride > 0 ? Math.sin(t * 11 * pp.walkStride) * 0.45 : 0;
      pochooLeftArm.rotation.x += (pp.leftArmX + pArmSwing - pochooLeftArm.rotation.x) * 0.18;
      pochooLeftArm.rotation.z += (pp.leftArmZ - pochooLeftArm.rotation.z) * 0.18;
      pochooRightArm.rotation.x += (pp.rightArmX - pArmSwing - pochooRightArm.rotation.x) * 0.18;
      pochooRightArm.rotation.z += (pp.rightArmZ - pochooRightArm.rotation.z) * 0.18;

      applyLegPose(pLegs, pp, t, pLegSpec);

      const pEyeSY = eyeScaleYForExpr(pp.eye, t + 1.6, 0.92);
      pochooEyeGroups.forEach((eg, i) => {
        const tgt = pp.eye === "wink" && i === 0 ? 0.95 : pEyeSY;
        eg.scale.y += (tgt - eg.scale.y) * 0.26;
        eg.scale.x += ((pp.eye === "wide" ? 1.18 : pp.eye === "squint" ? 1.18 : 1.0) - eg.scale.x) * 0.25;
      });
      // Pochoo's photo face blinks with its skin-tone lids.
      pLids.forEach((lid, i) => {
        const eyeSY = pp.eye === "wink" && i === 0 ? 0.95 : pEyeSY;
        const tgt = Math.max(0, Math.min(1, 1 - eyeSY));
        lid.scale.y += (tgt - lid.scale.y) * 0.3;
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
          projVec.set(kochooGroup.position.x, kochooGroup.position.y + 1.02, kochooGroup.position.z).project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          kochooHitRef.current.style.transform = `translate3d(${Math.round(sx - 56)}px, ${Math.round(sy - 72)}px, 0)`;
        }
        if (pochooHitRef.current) {
          projVec.set(pochooGroup.position.x, pochooGroup.position.y + 0.98, pochooGroup.position.z).project(camera);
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

