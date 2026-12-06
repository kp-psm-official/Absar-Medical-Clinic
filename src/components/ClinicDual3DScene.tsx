"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { MusePortal, MuseReactionId, PatientReactionId } from "@/lib/muse-config";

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
    ctx.fillRect(0, 0, 256, 30);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(title, 14, 21);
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
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.075, 28), seatMat);
    seat.position.y = 0.34;
    g.add(seat);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.30, 14), frameMat);
    stem.position.y = 0.17;
    g.add(stem);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 20), frameMat);
    base.position.y = 0.02;
    g.add(base);
    return g;
  }

  if (kind === "swivel") {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.44), seatMat);
    seat.position.set(0, 0.34, 0);
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.07), seatMat);
    back.position.set(0, 0.60, -0.20);
    g.add(back);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.30, 14), frameMat);
    stem.position.y = 0.17;
    g.add(stem);
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 5), frameMat);
    star.position.y = 0.02;
    g.add(star);
    return g;
  }

  // waiting or exam chair
  const seatWidth = kind === "exam" ? 0.58 : 0.52;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(seatWidth, 0.08, 0.48), seatMat);
  seat.position.set(0, 0.34, -0.02);
  g.add(seat);
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(seatWidth - 0.02, kind === "exam" ? 0.58 : 0.50, 0.07),
    seatMat
  );
  back.position.set(0, kind === "exam" ? 0.66 : 0.62, -0.24);
  g.add(back);

  for (const [lx, lz] of [
    [-0.21, -0.22],
    [0.21, -0.22],
    [-0.21, 0.18],
    [0.21, 0.18],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.34, 12), frameMat);
    leg.position.set(lx, 0.17, lz);
    g.add(leg);
  }
  return g;
}

function DualCharacterFallbackSvg({
  portal,
  museReaction,
  patientReaction,
}: {
  portal: MusePortal;
  museReaction: MuseReactionId;
  patientReaction: PatientReactionId;
}) {
  const coatColor = portal === "reception" || portal === "billing" ? "#087F5B" : "#FFFFFF";
  return (
    <svg
      viewBox="0 0 280 180"
      className="w-full h-full select-none bg-transparent"
      aria-label="Staff Muse and Patient Muse"
    >
      {/* Staff Muse on chair/stool at desk */}
      <g>
        <rect x="34" y="128" width="76" height="32" rx="6" fill="#15324B" />
        <rect x="44" y="84" width="52" height="52" rx="22" fill={coatColor} stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="70" cy="58" r="24" fill="#fde2cc" stroke="#e2b494" strokeWidth="1.5" />
        {/* White Muslim Topi */}
        <path d="M48 43 C48 23 92 23 92 43 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <rect x="48" y="40" width="44" height="6" rx="2" fill="#f8fafc" stroke="#087F5B" strokeWidth="1" />
        <circle cx="62" cy="57" r="3.4" fill="#15324B" />
        <circle cx="78" cy="57" r="3.4" fill="#15324B" />
        <path d="M62 68 Q70 75 78 68" fill="none" stroke="#087F5B" strokeWidth="2.5" strokeLinecap="round" />
        {museReaction !== "idle" && <text x="98" y="34" fontSize="14" fill="#087F5B">★</text>}
      </g>

      {/* Patient Muse seated on separate chair */}
      <g>
        <rect x="172" y="90" width="56" height="58" rx="8" fill="#15324B" />
        <rect x="176" y="102" width="48" height="44" rx="20" fill="#bfdbfe" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="200" cy={patientReaction === "waiting" ? "76" : "70"} r="22" fill="#fbd9bf" stroke="#ddb08f" strokeWidth="1.5" />
        <path d="M180 68 C182 52 218 52 220 68 Z" fill="#334155" />
        <line x1="189" y1={patientReaction === "waiting" ? "78" : "70"} x2="195" y2={patientReaction === "waiting" ? "79" : "70"} stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="205" y1={patientReaction === "waiting" ? "78" : "70"} x2="211" y2={patientReaction === "waiting" ? "79" : "70"} stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
        <path d={patientReaction === "waiting" ? "M194 87 Q200 86 206 87" : "M193 81 Q200 86 207 81"} fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function ClinicDual3DScene({
  portal,
  museReaction,
  patientReaction,
  animated,
  onClickMuse,
  onClickPatient,
}: {
  portal: MusePortal;
  museReaction: MuseReactionId;
  patientReaction: PatientReactionId;
  animated: boolean;
  onClickMuse: () => void;
  onClickPatient: () => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef({
    museReaction,
    patientReaction,
    animated,
    onClickMuse,
    onClickPatient,
  });
  stateRef.current = {
    museReaction,
    patientReaction,
    animated,
    onClickMuse,
    onClickPatient,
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

    // Genuinely transparent RGBA background — zero opaque backdrop fill
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.background = "transparent";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = null;

    // Camera framed cleanly around both seated characters + attached furniture
    const camera = new THREE.PerspectiveCamera(34, 1.6, 0.1, 30);
    camera.position.set(0.0, 1.44, 4.42);
    camera.lookAt(0.0, 0.72, 0.05);

    // Warm plush lighting
    const hemi = new THREE.HemisphereLight(0xfffbeb, 0x334155, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    keyLight.position.set(2.3, 4.2, 3.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2.6;
    keyLight.shadow.camera.right = 2.6;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.5);
    rimLight.position.set(-2.6, 2.0, -2.0);
    scene.add(rimLight);

    // Transparent shadow-only catcher (NO colored floor disk or room box)
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 6),
      new THREE.ShadowMaterial({ opacity: 0.18 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    // Soft plush / clay-like matte PBR materials (matching rounded plush aesthetic)
    const skinWarm = new THREE.MeshStandardMaterial({ color: 0xfde2cc, roughness: 0.85, metalness: 0.02 });
    const skinPatient = new THREE.MeshStandardMaterial({ color: 0xfad7bc, roughness: 0.86, metalness: 0.02 });
    const whitePlush = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.02 });
    const topiEmbroiderMat = new THREE.MeshStandardMaterial({ color: 0xd1fae5, roughness: 0.65, metalness: 0.05 });
    const amcGreenPlush = new THREE.MeshStandardMaterial({ color: 0x087f5b, roughness: 0.76, metalness: 0.04 });
    const amcNavyMat = new THREE.MeshStandardMaterial({ color: 0x15324b, roughness: 0.65, metalness: 0.08 });
    const deskWoodMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, metalness: 0.05 });
    const examPadMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7 });
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.85, transparent: true, opacity: 0.62 });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 });
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x15324b, roughness: 0.1, metalness: 0.15 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.55 });
    const patientShirtMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.86 });
    const patientTrouserMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.86 });
    const patientHairMat = new THREE.MeshStandardMaterial({ color: 0x3f2e26, roughness: 0.82 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.65 });

    function tagCharacter(group: THREE.Object3D, who: "muse" | "patient") {
      group.userData.character = who;
      group.traverse((c) => {
        c.userData.character = who;
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
    }

    // ================= CHARACTER 1: SEATED PLUSH STAFF MUSE (+ White Muslim Topi) =================
    const museGroup = new THREE.Group();
    museGroup.position.set(-0.82, 0, -0.02);
    museGroup.rotation.y = 0.22;

    // Role-specific Seat / Stool for Staff Muse
    const museChairKind = portal === "lab" || portal === "pharmacy" ? "stool" : "swivel";
    const museChair = buildCompactChairOrStool(
      museChairKind,
      portal === "reception" ? amcGreenPlush : amcNavyMat,
      metalMat
    );
    museGroup.add(museChair);

    // Seated Legs (rounded plush thighs + calves tucked at desk/stool)
    for (const sx of [-0.11, 0.11]) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.20, 10, 16), amcNavyMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(sx, 0.42, 0.12);
      museGroup.add(thigh);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.22, 10, 16), amcNavyMat);
      shin.position.set(sx, 0.21, 0.24);
      museGroup.add(shin);

      const boot = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), amcNavyMat);
      boot.scale.set(0.95, 0.65, 1.3);
      boot.position.set(sx, 0.048, 0.28);
      museGroup.add(boot);
    }

    // Torso / Plush Rounded Uniform Coat
    const museTorsoPivot = new THREE.Group();
    museTorsoPivot.position.set(0, 0.43, -0.02);
    museGroup.add(museTorsoPivot);

    const coatMat = portal === "reception" || portal === "billing" ? amcGreenPlush : whitePlush;
    const coatMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.24, 14, 24), coatMat);
    coatMesh.scale.set(1.05, 1.0, 0.92);
    coatMesh.position.y = 0.26;
    museTorsoPivot.add(coatMesh);

    // AMC Badge on chest
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.025), amcGreenPlush);
    crest.position.set(0.11, 0.34, 0.21);
    museTorsoPivot.add(crest);

    // Doctor Stethoscope around neck
    if (portal === "doctor") {
      const tube = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.022, 12, 28, Math.PI * 1.15), amcNavyMat);
      tube.position.set(0, 0.47, 0.09);
      tube.rotation.x = 0.85;
      tube.rotation.z = Math.PI + 0.1;
      museTorsoPivot.add(tube);

      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 20), metalMat);
      bell.rotation.x = Math.PI / 2;
      bell.position.set(0, 0.27, 0.235);
      museTorsoPivot.add(bell);
    }

    // Chubby Rounded Plush Arms + Gloves in Lab
    const handMat = portal === "lab" ? gloveMat : skinWarm;

    const museLeftArm = new THREE.Group();
    museLeftArm.position.set(-0.25, 0.40, 0.03);
    const leftUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.19, 10, 16), coatMat);
    leftUpper.position.y = -0.12;
    museLeftArm.add(leftUpper);
    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 14), handMat);
    leftHand.position.set(0, -0.25, 0.04);
    museLeftArm.add(leftHand);
    museTorsoPivot.add(museLeftArm);

    const museRightArm = new THREE.Group();
    museRightArm.position.set(0.25, 0.40, 0.03);
    const rightUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.19, 10, 16), coatMat);
    rightUpper.position.y = -0.12;
    museRightArm.add(rightUpper);
    const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 14), handMat);
    rightHand.position.set(0, -0.25, 0.04);
    museRightArm.add(rightHand);

    const museThumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.055, 8, 12), handMat);
    museThumb.position.set(0.045, -0.20, 0.06);
    museThumb.visible = false;
    museRightArm.add(museThumb);
    museTorsoPivot.add(museRightArm);

    // Plush Oversized Adorable Head + White Muslim Topi
    const museHeadGroup = new THREE.Group();
    museHeadGroup.position.set(0, 0.72, 0);
    museTorsoPivot.add(museHeadGroup);

    const museHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.31, 32, 24), skinWarm);
    museHeadMesh.scale.set(1.04, 0.96, 1.0);
    museHeadGroup.add(museHeadMesh);

    for (const sx of [-0.30, 0.30]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.060, 16, 12), skinWarm);
      ear.position.set(sx, 0, 0);
      museHeadGroup.add(ear);
    }

    // Traditional White Muslim Topi (preserved in every portal)
    const topiGroup = new THREE.Group();
    topiGroup.position.set(0, 0.22, -0.01);
    const topiBand = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.268, 0.125, 32), whitePlush);
    topiGroup.add(topiBand);
    const topiDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.255, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      whitePlush
    );
    topiDome.position.y = 0.055;
    topiGroup.add(topiDome);
    const topiTrim = new THREE.Mesh(new THREE.TorusGeometry(0.266, 0.018, 12, 36), topiEmbroiderMat);
    topiTrim.rotation.x = Math.PI / 2;
    topiTrim.position.y = -0.048;
    topiGroup.add(topiTrim);
    museHeadGroup.add(topiGroup);

    const museNose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), skinWarm);
    museNose.position.set(0, -0.025, 0.31);
    museHeadGroup.add(museNose);

    for (const sx of [-0.155, 0.155]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), cheekMat);
      cheek.scale.set(1.25, 0.82, 0.5);
      cheek.position.set(sx, -0.065, 0.255);
      museHeadGroup.add(cheek);
    }

    const museEyelids: THREE.Mesh[] = [];
    for (const sx of [-0.105, 0.105]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.064, 22, 18), eyeWhiteMat);
      eyeW.position.set(sx, 0.04, 0.255);
      museHeadGroup.add(eyeW);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.039, 18, 16), irisMat);
      iris.position.set(sx, 0.04, 0.292);
      museHeadGroup.add(iris);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), eyeWhiteMat);
      glint.position.set(sx + 0.014, 0.055, 0.324);
      museHeadGroup.add(glint);

      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.067, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        skinWarm
      );
      lid.position.set(sx, 0.04, 0.258);
      lid.rotation.x = -0.3;
      lid.scale.y = 0.08;
      museHeadGroup.add(lid);
      museEyelids.push(lid);
    }

    if (portal === "lab") {
      const goggleMat = new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.32,
        roughness: 0.1,
      });
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      for (const sx of [-0.105, 0.105]) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.095, 0.02), goggleMat);
        lens.position.set(sx, 0.04, 0.318);
        museHeadGroup.add(lens);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 8, 20), frameMat);
        rim.position.set(sx, 0.04, 0.322);
        museHeadGroup.add(rim);
      }
    }

    const museSmile = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.016, 10, 24, Math.PI),
      amcGreenPlush
    );
    museSmile.position.set(0, -0.095, 0.275);
    museSmile.rotation.z = Math.PI;
    museHeadGroup.add(museSmile);

    tagCharacter(museGroup, "muse");
    scene.add(museGroup);

    // ================= CHARACTER 2: PLUSH PATIENT MUSE ON WAITING / EXAM CHAIR =================
    const patientGroup = new THREE.Group();
    patientGroup.position.set(0.84, 0, 0.05);
    patientGroup.rotation.y = -0.24;

    const patientChairKind = portal === "doctor" ? "exam" : "waiting";
    const patientChair = buildCompactChairOrStool(
      patientChairKind,
      portal === "doctor" ? examPadMat : amcNavyMat,
      metalMat
    );
    patientGroup.add(patientChair);

    // Seated Plush Legs
    for (const sx of [-0.11, 0.11]) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.21, 10, 14), patientTrouserMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(sx, 0.42, 0.13);
      patientGroup.add(thigh);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.060, 0.23, 10, 14), patientTrouserMat);
      shin.position.set(sx, 0.21, 0.26);
      patientGroup.add(shin);

      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12), amcNavyMat);
      shoe.scale.set(0.92, 0.62, 1.28);
      shoe.position.set(sx, 0.046, 0.30);
      patientGroup.add(shoe);
    }

    // Patient Torso Pivot (gently leaned forward, calm & low-energy)
    const patientTorsoPivot = new THREE.Group();
    patientTorsoPivot.position.set(0, 0.43, -0.03);
    patientTorsoPivot.rotation.x = 0.09;
    patientGroup.add(patientTorsoPivot);

    const patientBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.22, 14, 24), patientShirtMat);
    patientBody.scale.set(1.04, 1.0, 0.92);
    patientBody.position.y = 0.24;
    patientTorsoPivot.add(patientBody);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.034, 10, 24), whitePlush);
    collar.rotation.x = Math.PI / 2 + 0.15;
    collar.position.set(0, 0.42, 0.02);
    patientTorsoPivot.add(collar);

    const patLeftArm = new THREE.Group();
    patLeftArm.position.set(-0.22, 0.38, 0.02);
    patLeftArm.rotation.x = -0.64;
    patLeftArm.rotation.z = -0.14;
    const pArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.21, 10, 14), patientShirtMat);
    pArmL.position.y = -0.13;
    patLeftArm.add(pArmL);
    const pHandL = new THREE.Mesh(new THREE.SphereGeometry(0.060, 14, 12), skinPatient);
    pHandL.position.y = -0.26;
    patLeftArm.add(pHandL);
    patientTorsoPivot.add(patLeftArm);

    const patRightArm = new THREE.Group();
    patRightArm.position.set(0.22, 0.38, 0.02);
    patRightArm.rotation.x = -0.64;
    patRightArm.rotation.z = 0.14;
    const pArmR = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.21, 10, 14), patientShirtMat);
    pArmR.position.y = -0.13;
    patRightArm.add(pArmR);
    const pHandR = new THREE.Mesh(new THREE.SphereGeometry(0.060, 14, 12), skinPatient);
    pHandR.position.y = -0.26;
    patRightArm.add(pHandR);
    patientTorsoPivot.add(patRightArm);

    // Patient Plush Head (head lowered at rest, distinct hair & calm tired eyes)
    const patHeadGroup = new THREE.Group();
    patHeadGroup.position.set(0, 0.67, 0.02);
    patHeadGroup.rotation.x = 0.26;
    patientTorsoPivot.add(patHeadGroup);

    const patHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 24), skinPatient);
    patHead.scale.set(1.04, 0.96, 1.0);
    patHeadGroup.add(patHead);

    const patHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.288, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      patientHairMat
    );
    patHair.rotation.x = -0.22;
    patHeadGroup.add(patHair);

    for (const sx of [-0.27, 0.27]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), skinPatient);
      ear.position.set(sx, 0, 0);
      patHeadGroup.add(ear);
    }

    const patNose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), skinPatient);
    patNose.position.set(0, -0.02, 0.28);
    patHeadGroup.add(patNose);

    const patEyelids: THREE.Mesh[] = [];
    for (const sx of [-0.095, 0.095]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 14), eyeWhiteMat);
      eyeW.position.set(sx, 0.025, 0.232);
      patHeadGroup.add(eyeW);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.033, 14, 12), irisMat);
      iris.position.set(sx, 0.025, 0.264);
      patHeadGroup.add(iris);

      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.060, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        skinPatient
      );
      lid.position.set(sx, 0.025, 0.236);
      lid.rotation.x = -0.15;
      lid.scale.y = 0.62;
      patHeadGroup.add(lid);
      patEyelids.push(lid);
    }

    const patMouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.013, 10, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 })
    );
    patMouth.position.set(0, -0.09, 0.248);
    patMouth.rotation.z = Math.PI;
    patMouth.scale.set(0.9, 0.4, 1);
    patHeadGroup.add(patMouth);

    tagCharacter(patientGroup, "patient");
    scene.add(patientGroup);

    // ================= COMPACT ATTACHED ROLE FURNITURE & PROPS =================
    const furnitureGroup = new THREE.Group();
    scene.add(furnitureGroup);

    if (portal === "reception" || portal === "billing" || portal === "reports" || portal === "admin" || portal === "dashboard" || portal === "welcome") {
      // Compact Reception / Portal Desk directly in front of Staff Muse + Laptop
      const deskBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.50, 0.34), amcNavyMat);
      deskBody.position.set(-0.74, 0.25, 0.46);
      deskBody.rotation.y = 0.14;
      deskBody.castShadow = true;
      deskBody.receiveShadow = true;
      furnitureGroup.add(deskBody);

      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 0.40), amcGreenPlush);
      deskTop.position.set(-0.74, 0.52, 0.46);
      deskTop.rotation.y = 0.14;
      deskTop.castShadow = true;
      furnitureGroup.add(deskTop);

      const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.025, 0.22), metalMat);
      lapBase.position.set(-0.68, 0.56, 0.44);
      lapBase.rotation.y = -0.12;
      furnitureGroup.add(lapBase);

      const lapTex = makeLaptopScreenTexture(portal === "reception" ? "RECEPTION" : "AMC HMS");
      const lapScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.22, 0.02),
        [metalMat, metalMat, metalMat, metalMat, new THREE.MeshBasicMaterial({ map: lapTex }), metalMat]
      );
      lapScreen.position.set(-0.66, 0.66, 0.53);
      lapScreen.rotation.y = -0.12;
      lapScreen.rotation.x = -0.26;
      furnitureGroup.add(lapScreen);
    }

    if (portal === "doctor") {
      // Compact Medical Desk in front of Doctor Muse + Chart + Bedside ECG Stand
      const medDesk = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.50, 0.34), deskWoodMat);
      medDesk.position.set(-0.76, 0.25, 0.45);
      medDesk.rotation.y = 0.15;
      medDesk.castShadow = true;
      furnitureGroup.add(medDesk);

      const medDeskTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.38), amcNavyMat);
      medDeskTop.position.set(-0.76, 0.51, 0.45);
      medDeskTop.rotation.y = 0.15;
      furnitureGroup.add(medDeskTop);

      // Prescription chart on Medical Desk
      const chart = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.30), whitePlush);
      chart.position.set(-0.68, 0.545, 0.44);
      chart.rotation.y = 0.1;
      furnitureGroup.add(chart);

      // Compact ECG Stand beside Examination Chair
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.78, 14), metalMat);
      pole.position.set(0.04, 0.39, -0.24);
      pole.castShadow = true;
      furnitureGroup.add(pole);

      const ecgTex = makeEcgScreenTexture();
      const ecgMonitor = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.28, 0.07),
        [amcNavyMat, amcNavyMat, amcNavyMat, amcNavyMat, new THREE.MeshBasicMaterial({ map: ecgTex }), amcNavyMat]
      );
      ecgMonitor.position.set(0.04, 0.88, -0.22);
      ecgMonitor.castShadow = true;
      furnitureGroup.add(ecgMonitor);
    }

    if (portal === "lab") {
      // Compact Laboratory Workbench + Microscope + Sample Tube Rack + Analyzer
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.50, 0.38), metalMat);
      bench.position.set(-0.76, 0.25, 0.45);
      bench.rotation.y = 0.12;
      bench.castShadow = true;
      furnitureGroup.add(bench);

      const tubeColors = [0xef4444, 0x0ea5e9, 0x10b981];
      tubeColors.forEach((col, i) => {
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.026, 0.026, 0.15, 14),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 })
        );
        tube.position.set(-1.10 + i * 0.075, 0.58, 0.42);
        tube.castShadow = true;
        furnitureGroup.add(tube);
      });

      const analyzer = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.22), whitePlush);
      analyzer.position.set(-0.76, 0.62, 0.45);
      analyzer.castShadow = true;
      furnitureGroup.add(analyzer);

      const microBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.20), amcNavyMat);
      microBase.position.set(-0.42, 0.525, 0.42);
      furnitureGroup.add(microBase);

      const microTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.22, 16), amcGreenPlush);
      microTube.position.set(-0.42, 0.66, 0.42);
      microTube.rotation.z = 0.22;
      furnitureGroup.add(microTube);
    }

    if (portal === "pharmacy") {
      // Compact Medicine Cabinet Shelf Unit + Small Pharmacy Counter + Sealed Medicine Bag
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.24, 0.20), whitePlush);
      cabinet.position.set(-1.32, 0.62, -0.40);
      cabinet.rotation.y = 0.38;
      cabinet.castShadow = true;
      furnitureGroup.add(cabinet);

      const boxColors = [0x087f5b, 0x0284c7, 0xf59e0b, 0xe11d48];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const item = new THREE.Mesh(
            col === 1
              ? new THREE.CylinderGeometry(0.055, 0.055, 0.18, 14)
              : new THREE.BoxGeometry(0.14, 0.16, 0.12),
            new THREE.MeshStandardMaterial({ color: boxColors[(row + col) % boxColors.length], roughness: 0.45 })
          );
          item.position.set(-1.46 + col * 0.19, 0.36 + row * 0.32, -0.32 + col * 0.06);
          item.rotation.y = 0.38;
          item.castShadow = true;
          furnitureGroup.add(item);
        }
      }

      const counter = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.50, 0.32), amcNavyMat);
      counter.position.set(-0.74, 0.25, 0.45);
      counter.rotation.y = 0.12;
      counter.castShadow = true;
      furnitureGroup.add(counter);

      const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.045, 0.36), amcGreenPlush);
      counterTop.position.set(-0.74, 0.51, 0.45);
      counterTop.rotation.y = 0.12;
      furnitureGroup.add(counterTop);

      const medBag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.20, 0.11), amcGreenPlush);
      medBag.position.set(-0.42, 0.62, 0.43);
      medBag.castShadow = true;
      furnitureGroup.add(medBag);
    }

    // Floating 3D Sparkles Pool on interactions
    const particleGroup = new THREE.Group();
    scene.add(particleGroup);
    const sparkleMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.055, 0),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0xf59e0b : 0xf472b6,
          roughness: 0.3,
          transparent: true,
          opacity: 0,
        })
      );
      particleGroup.add(m);
      sparkleMeshes.push(m);
    }

    // Raycaster & Interaction
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let sparkClock = -10;
    let sparkOriginX = -0.82;
    let lastMuseReact = stateRef.current.museReaction;
    let lastPatReact = stateRef.current.patientReaction;

    function hitCharacter(ev: PointerEvent): "muse" | "patient" | null {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([museGroup, patientGroup], true);
      if (hits.length === 0) return null;
      return (hits[0].object.userData.character as "muse" | "patient") || null;
    }

    function onPointerMove(ev: PointerEvent) {
      const who = hitCharacter(ev);
      renderer.domElement.style.cursor = who ? "pointer" : "default";
    }

    function onPointerDown(ev: PointerEvent) {
      const who = hitCharacter(ev);
      if (who === "patient") stateRef.current.onClickPatient();
      else stateRef.current.onClickMuse();
    }

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);

    function handleResize() {
      if (!container) return;
      const w = Math.max(160, container.clientWidth);
      const h = Math.max(110, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    let rafId = 0;
    const startMs = performance.now();

    function animate(nowMs: number) {
      rafId = requestAnimationFrame(animate);
      const t = (nowMs - startMs) / 1000;
      const { museReaction: mr, patientReaction: pr, animated: isAnim } = stateRef.current;

      if (mr !== lastMuseReact && mr !== "idle") {
        sparkClock = t;
        sparkOriginX = -0.82;
      }
      if (pr !== lastPatReact && pr !== "waiting") {
        sparkClock = t;
        sparkOriginX = 0.84;
      }
      lastMuseReact = mr;
      lastPatReact = pr;

      if (!isAnim) {
        renderer.render(scene, camera);
        return;
      }

      // ---- 1) Staff Muse Seated Animation ----
      const breath = Math.sin(t * 2.4) * 0.015;
      museTorsoPivot.scale.y = 1 + breath;
      museGroup.position.y = mr === "happy-dance" || mr === "celebrate" ? Math.abs(Math.sin(t * 8.5)) * 0.10 : 0;

      const blinkCycle = t % 3.6;
      const museBlink = blinkCycle > 3.42 && blinkCycle < 3.56 ? 0.92 : mr === "laugh" ? 0.72 : 0.08;
      for (const lid of museEyelids) {
        lid.scale.y += (museBlink - lid.scale.y) * 0.35;
      }

      let mHeadX = Math.sin(t * 1.1) * 0.04;
      let mHeadY = Math.sin(t * 0.8) * 0.12;
      let mLeftX = -0.58 + Math.sin(t * 7.5) * 0.12;
      let mRightX = -0.58 - Math.sin(t * 7.5) * 0.12;
      let mRightZ = 0.14;

      if (portal === "doctor") {
        mLeftX = -0.45 + Math.sin(t * 2.0) * 0.08;
        mRightX = -0.62 + Math.sin(t * 2.2) * 0.12;
        mHeadY = 0.22 + Math.sin(t * 1.2) * 0.12;
      } else if (portal === "lab") {
        mHeadX = 0.14 + Math.sin(t * 1.4) * 0.08;
      } else if (portal === "pharmacy") {
        mHeadY = Math.sin(t * 1.2) * 0.28;
      }

      museThumb.visible = mr === "thumbs-up";

      if (mr === "wave") {
        mRightX = -2.45;
        mRightZ = -0.45 + Math.sin(t * 12) * 0.35;
      } else if (mr === "adjust-topi") {
        mRightX = -2.75;
        mRightZ = 0.34 + Math.sin(t * 8) * 0.08;
        mHeadY = -0.04;
      } else if (mr === "happy-dance" || mr === "celebrate") {
        mRightX = -2.2 + Math.sin(t * 10) * 0.35;
        mLeftX = -2.2 - Math.sin(t * 10) * 0.35;
        mHeadY = Math.sin(t * 9) * 0.24;
      } else if (mr === "laugh") {
        mHeadX = -0.18 + Math.sin(t * 14) * 0.06;
      } else if (mr === "surprised") {
        mHeadX = -0.14;
        mRightX = -1.25;
      } else if (mr === "thumbs-up") {
        mRightX = -1.28;
        mRightZ = -0.1;
      }

      museHeadGroup.rotation.x += (mHeadX - museHeadGroup.rotation.x) * 0.18;
      museHeadGroup.rotation.y += (mHeadY - museHeadGroup.rotation.y) * 0.18;
      museLeftArm.rotation.x += (mLeftX - museLeftArm.rotation.x) * 0.18;
      museRightArm.rotation.x += (mRightX - museRightArm.rotation.x) * 0.2;
      museRightArm.rotation.z += (mRightZ - museRightArm.rotation.z) * 0.2;

      // ---- 2) Patient Muse Calm Tired Waiting Pose ----
      const patBreath = Math.sin(t * 1.7 + 1.0) * 0.012;
      patientTorsoPivot.scale.y = 1 + patBreath;

      const patBlinkCycle = (t + 1.4) % 4.4;
      const patIdleLid = patBlinkCycle > 4.24 ? 0.94 : 0.58;

      const patGlanceWindow = t % 6.0;
      const glanceTowardStaff = patGlanceWindow > 4.2 ? -0.22 : 0.02;

      let pHeadX = 0.26;
      let pHeadY = glanceTowardStaff;
      let pRightArmX = -0.64;
      let pRightArmZ = 0.14;
      let pLidTarget = patIdleLid;
      let pMouthScaleY = 0.42;

      if (pr !== "waiting") {
        pHeadX = -0.05;
        pHeadY = -0.18;
        pLidTarget = 0.12;
        pMouthScaleY = 1.0;
        if (pr === "look-up-wave") {
          pRightArmX = -2.1;
          pRightArmZ = -0.35 + Math.sin(t * 10) * 0.25;
        } else if (pr === "shy-thanks") {
          pHeadX = 0.06 + Math.sin(t * 6) * 0.06;
        }
      }

      patHeadGroup.rotation.x += (pHeadX - patHeadGroup.rotation.x) * 0.1;
      patHeadGroup.rotation.y += (pHeadY - patHeadGroup.rotation.y) * 0.1;
      patRightArm.rotation.x += (pRightArmX - patRightArm.rotation.x) * 0.12;
      patRightArm.rotation.z += (pRightArmZ - patRightArm.rotation.z) * 0.12;
      patMouth.scale.y += (pMouthScaleY - patMouth.scale.y) * 0.15;
      for (const lid of patEyelids) {
        lid.scale.y += (pLidTarget - lid.scale.y) * 0.2;
      }

      // ---- 3) 3D Sparkles ----
      const sparkAge = t - sparkClock;
      sparkleMeshes.forEach((sm, idx) => {
        const mat = sm.material as THREE.MeshStandardMaterial;
        if (sparkAge >= 0 && sparkAge < 1.3) {
          const angle = (idx / sparkleMeshes.length) * Math.PI * 2 + t * 2;
          sm.position.set(
            sparkOriginX + Math.cos(angle) * 0.35,
            1.45 + sparkAge * 0.52 + Math.sin(idx) * 0.12,
            0.25 + Math.sin(angle) * 0.18
          );
          sm.rotation.y = t * 4;
          mat.opacity = Math.max(0, 1 - sparkAge / 1.3);
        } else {
          mat.opacity = 0;
        }
      });

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      disposeObject3D(scene);
      renderer.dispose();
    };
  }, [portal]);

  if (webglFailed) {
    return (
      <DualCharacterFallbackSvg
        portal={portal}
        museReaction={museReaction}
        patientReaction={patientReaction}
      />
    );
  }

  return <div ref={hostRef} className="w-full h-full bg-transparent" />;
}
