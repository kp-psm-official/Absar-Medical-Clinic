import { NextResponse } from "next/server";
import { downloadFromB2, isB2Configured } from "@/lib/b2";

// Public video route: serves the Doctor Sahab & Muhtaram clinic video
// stored in the Private Backblaze B2 bucket, without making the bucket
// public and without paying Backblaze's $1 public-bucket fee. The video
// is fetched server-side with a signed S3 GET (the B2 keys never leave
// the server) and streamed back to the visitor's browser.
//
// Only one exact key is allowed — the approved Doctor Portal video —
// so this route can never be used to fetch another bucket object or
// an arbitrary B2 file. No login is needed here: the video plays on
// the staff-only Doctor Portal, which already requires a staff
// sign-in. This route is deliberately separate from /api/photo, whose
// image-only restrictions are left untouched.
export const dynamic = "force-dynamic";

// Exact allowlist of video keys this route may serve. Add a new entry
// here (and only here) when another portal video is approved.
const ALLOWED_VIDEO_KEYS = new Set([
  "amc/photos/videos/kochoo-pochoo-doctor-portal-upload.mp4",
]);

export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key") || "";
  if (!ALLOWED_VIDEO_KEYS.has(key)) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }
  if (!isB2Configured()) {
    return NextResponse.json({ error: "Video storage is not set up yet." }, { status: 503 });
  }
  let res: Response | null;
  try {
    res = await downloadFromB2(key);
  } catch (e) {
    console.error("B2 video fetch failed:", e);
    return NextResponse.json({ error: "Video could not be loaded." }, { status: 502 });
  }
  if (!res) {
    return NextResponse.json({ error: "Video storage is not set up yet." }, { status: 503 });
  }
  if (!res.ok) {
    return NextResponse.json({ error: "Video not found." }, { status: res.status === 404 ? 404 : 502 });
  }
  const contentType = res.headers.get("content-type") || "";
  if (contentType !== "video/mp4") {
    console.error("B2 video has unexpected content-type:", contentType, "for key:", key);
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }
  const headers = new Headers();
  headers.set("Content-Type", "video/mp4");
  headers.set("Accept-Ranges", "bytes");
  const len = res.headers.get("content-length");
  if (len) headers.set("Content-Length", len);
  // One hour in the public cache, like the photo route: the video
  // rarely changes, but a replaced video should stop showing the
  // same day.
  headers.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=3600");
  return new Response(res.body, { headers });
}
