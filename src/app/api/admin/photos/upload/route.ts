import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/session";
import { b2DisplayUrl, isB2Configured, uploadToB2 } from "@/lib/b2";

// Admin-only: upload a photo from the PC to Backblaze B2 storage
// and return its B2 URL as JSON, plus displayUrl — the /api/photo
// address visitors use to see it (the bucket is Private, so the raw
// B2 URL alone would not display). Only the B2 URL is saved in the
// database — never the image data itself. Images only, max 2 MB.
// Body: multipart form, field "photo" (file), field "kind"
// ("staff" or "doctor"). Returns { ok: true, url } or an error.
export async function POST(req: Request) {
  try {
    const s = getStaffSession();
    if (!s) return NextResponse.json({ ok: false, error: "Please sign in as staff first." }, { status: 401 });
    if (s.role !== "ADMIN") return NextResponse.json({ ok: false, error: "Admin only." }, { status: 403 });
    if (!isB2Configured()) {
      return NextResponse.json(
        { ok: false, error: "Photo storage (Backblaze B2) is not set up yet. Add the B2 keys in Vercel first." },
        { status: 503 }
      );
    }
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return NextResponse.json({ ok: false, error: "Could not read the uploaded photo." }, { status: 400 });
    }
    const file = form.get("photo");
    if (!file || typeof file === "string" || file.size === 0) {
      return NextResponse.json({ ok: false, error: "Please choose an image file to upload." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ ok: false, error: "Please choose an image file (JPG, PNG, or similar)." }, { status: 400 });
    }
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ ok: false, error: "That photo is too large. Please choose an image under 2 MB." }, { status: 413 });
    }
    const kind = String(form.get("kind") || "staff");
    const prefix = kind === "doctor" ? "doctors" : kind === "homepage" ? "homepage" : "staff";
    const buf = Buffer.from(await file.arrayBuffer());
    const url = await uploadToB2(buf, file.type, prefix);
    return NextResponse.json({ ok: true, url, displayUrl: b2DisplayUrl(url) });
  } catch (e) {
    console.error("B2 photo upload failed:", e);
    return NextResponse.json({ ok: false, error: "Upload to photo storage failed. Please try again." }, { status: 502 });
  }
}
