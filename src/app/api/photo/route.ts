import { NextResponse } from "next/server";
import { downloadFromB2, isB2Configured, isValidB2PhotoKey } from "@/lib/b2";

// Public photo route: serves a photo stored in the Private Backblaze
// B2 bucket, without making the bucket public and without paying
// Backblaze's $1 public-bucket fee. The photo is fetched server-side
// with a signed S3 GET (the B2 keys never leave the server) and
// streamed back to the visitor's browser.
//
// Only keys our own uploads create are allowed
// (amc/photos/<homepage|doctors|staff>/<date>-<id>.<ext>), so this
// route can never be used to fetch another bucket or an arbitrary
// B2 object. No login is needed: clinic photos are public-facing
// (homepage hero, doctor and staff photos).
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key") || "";
  if (!isValidB2PhotoKey(key)) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }
  if (!isB2Configured()) {
    return NextResponse.json({ error: "Photo storage is not set up yet." }, { status: 503 });
  }
  let res: Response | null;
  try {
    res = await downloadFromB2(key);
  } catch (e) {
    console.error("B2 photo fetch failed:", e);
    return NextResponse.json({ error: "Photo could not be loaded." }, { status: 502 });
  }
  if (!res) {
    return NextResponse.json({ error: "Photo storage is not set up yet." }, { status: 503 });
  }
  if (!res.ok) {
    return NextResponse.json({ error: "Photo not found." }, { status: res.status === 404 ? 404 : 502 });
  }
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.startsWith("image/")) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }
  const headers = new Headers();
  headers.set("Content-Type", contentType);
  const len = res.headers.get("content-length");
  if (len) headers.set("Content-Length", len);
  // One hour in the public cache: photos rarely change, but a
  // deleted or replaced photo should stop showing the same day.
  headers.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=3600");
  return new Response(res.body, { headers });
}
