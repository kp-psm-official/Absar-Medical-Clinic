"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

// Homepage photo uploader with size selection and cropping.
// Admin picks a photo from the PC, picks a size (Wide 16:9, Standard 4:3,
// Square 1:1, Tall 3:4), drags the photo inside the crop box and zooms to
// frame it, and the live preview shows exactly what will be saved. On
// upload, the visible crop is drawn to a canvas at the size below and the
// cropped image is sent to the upload endpoint, which replaces (deletes)
// the old photo. No new libraries: the crop is plain canvas, so the page
// stays fast.
//
// The same cropper is reused for staff and doctor photos: pass
// endpoint="/api/admin/photos/upload", extraFields={ kind: "staff" }
// (or "doctor") and an onUploaded callback, and the cropped photo is
// uploaded there instead of the homepage endpoint. Square 1:1 is the
// default size for profile photos. When onUploaded is given, no page
// redirect happens — the caller saves the returned URL instead.

const SIZES = [
  { id: "16:9", label: "Wide 16:9", hint: "Best for the home page", ratio: 16 / 9, outW: 1600, outH: 900 },
  { id: "4:3", label: "Standard 4:3", hint: "A little taller", ratio: 4 / 3, outW: 1200, outH: 900 },
  { id: "1:1", label: "Square 1:1", hint: "Same width and height", ratio: 1, outW: 1000, outH: 1000 },
  { id: "3:4", label: "Tall 3:4", hint: "Portrait shape", ratio: 3 / 4, outW: 900, outH: 1200 },
] as const;

type SizeId = (typeof SIZES)[number]["id"];

export default function PhotoCropUploader({
  defaultSize = "16:9",
  endpoint = "/api/admin/homepage-photo/upload?json=1",
  extraFields = {},
  onUploaded,
  title = "Upload a photo from your PC — with size & crop",
  previewHint = "this is exactly what will show on the home page",
  note = "Images only, max 2 MB. The photo is stored in Backblaze B2 photo storage (only its link is saved in the database). Uploading a new photo replaces the old one — the old photo is deleted from B2 and no longer shows anywhere. The size you pick is the exact shape saved on the home page. If B2 is not set up yet, the upload will tell you the keys are missing.",
}: {
  defaultSize?: SizeId;
  endpoint?: string;
  extraFields?: Record<string, string>;
  onUploaded?: (data: { url: string; displayUrl?: string }) => void;
  title?: string;
  previewHint?: string;
  note?: string;
}) {
  const [imgUrl, setImgUrl] = useState("");
  const [imgName, setImgName] = useState("");
  const [natW, setNatW] = useState(0);
  const [natH, setNatH] = useState(0);
  const [sizeId, setSizeId] = useState<SizeId>(defaultSize);
  const groupName = useId();
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  const size = SIZES.find((s) => s.id === sizeId) || SIZES[0];

  // Displayed size of the image inside the crop box, and the position
  // clamped so the image always covers the whole box.
  const clampPos = useCallback(
    (x: number, y: number, z: number) => {
      const box = boxRef.current;
      if (!box || !natW || !natH) return { x, y };
      const bw = box.clientWidth;
      const bh = box.clientHeight;
      const base = Math.max(bw / natW, bh / natH);
      const dw = natW * base * z;
      const dh = natH * base * z;
      return {
        x: Math.min(0, Math.max(bw - dw, x)),
        y: Math.min(0, Math.max(bh - dh, y)),
      };
    },
    [natW, natH]
  );

  const dispSize = useCallback(() => {
    const box = boxRef.current;
    if (!box || !natW || !natH) return { w: 0, h: 0, base: 1 };
    const base = Math.max(box.clientWidth / natW, box.clientHeight / natH);
    return { w: natW * base * zoom, h: natH * base * zoom, base };
  }, [natW, natH, zoom]);

  // Re-clamp when the size or zoom changes so the photo stays covering.
  useEffect(() => {
    setPos((p) => clampPos(p.x, p.y, zoom));
  }, [sizeId, zoom, clampPos]);

  function onFile(f: File | undefined) {
    setMsg("");
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setMsg("Please choose an image file (JPG, PNG, or similar).");
      return;
    }
    if (f.size > 2 * 1024 * 1024) {
      setMsg("That photo is too large. Please choose an image under 2 MB.");
      return;
    }
    const url = URL.createObjectURL(f);
    setImgName(f.name);
    setZoom(1);
    setPos({ x: 0, y: 0 });
    setImgUrl(url);
  }

  function onImgLoad() {
    const img = imgRef.current;
    if (!img) return;
    setNatW(img.naturalWidth);
    setNatH(img.naturalHeight);
    setPos({ x: 0, y: 0 });
  }

  function onPointerDown(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d) return;
    setPos(clampPos(d.x + (e.clientX - d.px), d.y + (e.clientY - d.py), zoom));
  }
  function onPointerUp() {
    dragRef.current = null;
  }

  async function uploadCropped() {
    const img = imgRef.current;
    const box = boxRef.current;
    if (!img || !box || !natW || !natH) return;
    setBusy(true);
    setMsg("");
    try {
      const { w: dw, base } = dispSize();
      const factor = natW / dw; // displayed pixels -> original pixels
      const sx = (0 - pos.x) * factor;
      const sy = (0 - pos.y) * factor;
      const sw = box.clientWidth * factor;
      const sh = box.clientHeight * factor;
      const canvas = document.createElement("canvas");
      canvas.width = size.outW;
      canvas.height = size.outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Your browser could not crop the photo.");
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size.outW, size.outH);
      let blob: Blob | null = null;
      for (const q of [0.85, 0.7, 0.55]) {
        blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", q));
        if (blob && blob.size <= 2 * 1024 * 1024) break;
      }
      if (!blob || blob.size > 2 * 1024 * 1024) {
        setMsg("The cropped photo is still over 2 MB. Please choose a smaller photo.");
        return;
      }
      const form = new FormData();
      form.append("photo", blob, imgName.replace(/\.[^.]+$/, "") + "-cropped.jpg");
      for (const [k, v] of Object.entries(extraFields)) form.append(k, v);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: form,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setMsg(data?.error || "Upload failed. Please try again.");
        return;
      }
      // Staff/doctor use: hand the uploaded URL back to the caller
      // (it writes it into the form) instead of leaving the page.
      if (onUploaded) {
        onUploaded({ url: data.url, displayUrl: data.displayUrl });
        setImgUrl("");
        setImgName("");
        setNatW(0);
        setNatH(0);
        setMsg("");
        return;
      }
      window.location.href = `${data.redirect}&crop=${encodeURIComponent(size.label)}`;
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const disp = dispSize();

  return (
    <div className="space-y-3">
      <p className="text-sm font-bold text-amc-navy">{title}</p>

      {/* Size selection */}
      <div>
        <p className="text-xs font-bold text-slate-600 mb-1.5">1. Choose a photo size</p>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => (
            <label
              key={s.id}
              className={`cursor-pointer border rounded-lg px-3 py-2 text-sm ${sizeId === s.id ? "border-amc-green bg-emerald-50 ring-1 ring-amc-green" : "border-slate-300 bg-white"}`}
            >
              <input type="radio" name={groupName} value={s.id} checked={sizeId === s.id} onChange={() => setSizeId(s.id)} className="sr-only" />
              <span className="font-bold text-amc-navy block">{s.label}</span>
              <span className="text-xs text-slate-500">{s.hint}</span>
            </label>
          ))}
        </div>
      </div>

      {/* File picker */}
      <div>
        <p className="text-xs font-bold text-slate-600 mb-1.5">2. Choose a photo from your PC</p>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => onFile(e.target.files?.[0])}
          className="w-full sm:w-auto border border-slate-300 rounded-lg p-2 text-sm bg-white"
        />
      </div>

      {/* Live crop preview */}
      {imgUrl && (
        <div>
          <p className="text-xs font-bold text-slate-600 mb-1.5">
            3. Drag the photo to frame it, use the zoom slider, then upload — {previewHint} ({size.label}, {size.outW} x {size.outH})
          </p>
          <div
            ref={boxRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            className="relative w-full max-w-xl overflow-hidden rounded-lg border-2 border-amc-green bg-slate-900 touch-none select-none cursor-grab active:cursor-grabbing"
            style={{ aspectRatio: String(size.ratio) }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={imgUrl}
              onLoad={onImgLoad}
              alt="Photo to crop"
              draggable={false}
              className="absolute max-w-none"
              style={{ width: disp.w || "auto", height: disp.h || "auto", left: pos.x, top: pos.y }}
            />
          </div>
          <div className="flex items-center gap-2 mt-2 max-w-xl">
            <span className="text-xs text-slate-600 whitespace-nowrap">Zoom out</span>
            <input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1" aria-label="Zoom" />
            <span className="text-xs text-slate-600 whitespace-nowrap">Zoom in</span>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            <button type="button" onClick={uploadCropped} disabled={busy || !natW} className="bg-amc-green text-white px-4 py-2.5 rounded-lg font-bold text-sm disabled:opacity-50">
              {busy ? "Uploading…" : `Upload cropped photo (${size.label})`}
            </button>
            <button
              type="button"
              onClick={() => {
                setImgUrl("");
                setImgName("");
                setNatW(0);
                setNatH(0);
                setMsg("");
              }}
              className="border border-slate-300 bg-white text-amc-navy px-4 py-2.5 rounded-lg font-bold text-sm"
            >
              Choose a different photo
            </button>
          </div>
        </div>
      )}

      {msg && <p className="text-sm font-bold text-red-700">{msg}</p>}
      <p className="text-xs text-slate-500">{note}</p>
    </div>
  );
}
