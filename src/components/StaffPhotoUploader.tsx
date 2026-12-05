"use client";

import { useState } from "react";
import PhotoCropUploader from "@/components/PhotoCropUploader";

// Photo upload from the PC for one staff member or doctor, used in
// the Admin portal (Add Staff form, quick-add form, and edit rows for
// every staff member and doctor). Admin picks a photo, crops it first
// — Square 1:1 is the default, best for a profile photo, with the
// other sizes still available — then the cropped photo is uploaded to
// Backblaze B2 photo storage and only its B2 URL is saved in the
// database — the database never holds image data. Admin-only (the
// upload route checks the ADMIN role). Images only, max 2 MB.
//
// The bucket is Private, so a raw B2 URL would not display in a
// browser: the preview below shows the photo through /api/photo
// (see displaySrc), while the hidden input keeps the raw B2 URL,
// which is what the database stores. When Admin saves the form with
// a new photo, the old B2 photo is deleted (see updateStaff /
// updateDoctor in src/lib/handlers.ts). Admin can also paste a photo
// link in the text box instead of uploading from the PC.
function displaySrc(u: string): string {
  if (!u) return u;
  const m = u.match(/\.backblazeb2\.com\/(?:file\/)?[^/]+\/(amc\/photos\/\S+)$/);
  if (m) return `/api/photo?key=${encodeURIComponent(m[1])}`;
  return u;
}
//
// The component lives inside a plain HTML form: the cropper uploads
// the cropped photo immediately when Admin picks and crops it, shows
// a preview, and writes the returned B2 URL into a hidden input with
// the form's field name, so the normal Save/Add button then saves
// that URL. Pressing Save is what replaces the old photo.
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
  const [msg, setMsg] = useState("");

  function onUploaded(data: { url: string; displayUrl?: string }) {
    setUrl(data.url);
    setPreview(data.displayUrl || data.url);
    setMsg("Photo cropped and uploaded. Press Save to keep it.");
  }

  return (
    <div className="space-y-2 sm:col-span-2">
      <span className="text-xs font-bold text-slate-600 block">Photo — upload from PC and crop</span>
      <div className="flex flex-wrap items-center gap-2">
        {preview && !preview.startsWith("data:") && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Staff photo" className="w-12 h-12 rounded-full object-cover border border-slate-300 shrink-0" />
        )}
      </div>
      <PhotoCropUploader
        defaultSize="1:1"
        endpoint="/api/admin/photos/upload"
        extraFields={{ kind }}
        onUploaded={onUploaded}
        title="Choose a photo, crop it, then upload"
        previewHint="this is exactly what will be saved as the profile photo"
        note="Square 1:1 is best for a profile photo. Images only, max 2 MB. Photos are stored in Backblaze B2, not in the database. Uploading a new photo here does not replace the saved one until you press Save — then the old photo is deleted from B2."
      />
      <input
        type="text"
        value={url}
        onChange={(e) => { setUrl(e.target.value); setPreview(displaySrc(e.target.value)); setMsg(""); }}
        placeholder="Or paste a photo link"
        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
      />
      <input type="hidden" name={name} value={url} />
      {msg && <p className="text-xs font-bold text-emerald-700">{msg}</p>}
    </div>
  );
}
