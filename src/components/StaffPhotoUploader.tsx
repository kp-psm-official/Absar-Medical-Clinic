"use client";

import { useState } from "react";

// Photo upload from the PC for one staff member or doctor, used in
// the Admin portal (Add Staff form, edit staff rows, edit doctor
// rows). The photo is uploaded to Backblaze B2 photo storage and
// only its B2 URL is saved in the database — the database never
// holds image data. Admin-only (the upload route checks the ADMIN
// role). Images only, max 2 MB.
//
// The bucket is Private, so a raw B2 URL would not display in a
// browser: the preview below shows the photo through /api/photo
// (see displaySrc), while the hidden input keeps the raw B2 URL,
// which is what the database stores.
function displaySrc(u: string): string {
  if (!u) return u;
  const m = u.match(/\.backblazeb2\.com\/(?:file\/)?[^/]+\/(amc\/photos\/\S+)$/);
  if (m) return `/api/photo?key=${encodeURIComponent(m[1])}`;
  return u;
}
//
// The component lives inside a plain HTML form: it uploads the photo
// immediately when Admin picks it, shows a preview, and writes the
// returned B2 URL into a hidden input with the form's field name, so
// the normal Save/Add button then saves that URL. Admin can also
// paste a photo link in the text box instead.
export default function StaffPhotoUploader({
  name = "photoUrl",
  defaultValue = "",
  kind = "staff",
}: {
  name?: string;
  defaultValue?: string;
  kind?: "staff" | "doctor";
}) {
  const [url, setUrl] = useState(defaultValue);
  const [preview, setPreview] = useState(displaySrc(defaultValue));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function onFile(f: File | undefined) {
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
    setBusy(true);
    try {
      const form = new FormData();
      form.append("photo", f);
      form.append("kind", kind);
      const res = await fetch("/api/admin/photos/upload", { method: "POST", body: form });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setMsg(data?.error || "Upload failed. Please try again.");
        return;
      }
      setUrl(data.url);
      setPreview(data.displayUrl || data.url);
    } catch {
      setMsg("Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2 sm:col-span-2">
      <span className="text-xs font-bold text-slate-600 block">Photo — upload from PC</span>
      <div className="flex flex-wrap items-center gap-2">
        {preview && !preview.startsWith("data:") && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Staff photo" className="w-12 h-12 rounded-full object-cover border border-slate-300 shrink-0" />
        )}
        <input
          type="file"
          accept="image/*"
          onChange={(e) => onFile(e.target.files?.[0])}
          className="border border-slate-300 rounded-lg p-2 text-sm bg-white"
        />
        {busy && <span className="text-xs font-bold text-amc-dark">Uploading…</span>}
      </div>
      <input
        type="text"
        value={url}
        onChange={(e) => { setUrl(e.target.value); setPreview(displaySrc(e.target.value)); }}
        placeholder="Or paste a photo link"
        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
      />
      <input type="hidden" name={name} value={url} />
      {msg && <p className="text-xs font-bold text-red-700">{msg}</p>}
      <p className="text-xs text-slate-500">Photos are stored in Backblaze B2, not in the database. Images only, max 2 MB.</p>
    </div>
  );
}
