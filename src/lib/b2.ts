// Backblaze B2 photo storage, via the S3-compatible API.
// No new libraries: the S3 PUT/DELETE calls are plain fetch with an
// AWS Signature V4 signature made with Node's crypto module.
//
// Env vars (Vercel, AMC project only, Production + Preview):
//   B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET_NAME,
//   B2_ENDPOINT (e.g. https://s3.us-west-004.backblazeb2.com),
//   B2_PUBLIC_URL (e.g. https://f005.backblazeb2.com/file/amc-clinic-photos)
// No keys are ever hardcoded or committed. If the required vars are
// missing, isB2Configured() is false and every upload returns a
// clear "not set up yet" message instead of failing silently or
// falling back to storing image data in the database.
//
// Only the public URL is ever stored in the database (ClinicSetting
// homepagePhotoUrl, Doctor.photoUrl, Staff.photoUrl) — never the
// image data itself, so the database stays light.
import { createHash, createHmac, randomBytes } from "crypto";

export type B2Config = {
  keyId: string;
  applicationKey: string;
  bucket: string;
  endpoint: string;
  publicUrl: string;
};

export function getB2Config(): B2Config | null {
  const keyId = (process.env.B2_KEY_ID || "").trim();
  const applicationKey = (process.env.B2_APPLICATION_KEY || "").trim();
  const bucket = (process.env.B2_BUCKET_NAME || "").trim();
  if (!keyId || !applicationKey || !bucket) return null;
  const endpoint = (process.env.B2_ENDPOINT || "https://s3.us-west-000.backblazeb2.com").trim().replace(/\/+$/, "");
  const publicUrl = (process.env.B2_PUBLIC_URL || "").trim().replace(/\/+$/, "");
  return { keyId, applicationKey, bucket, endpoint, publicUrl };
}

export function isB2Configured(): boolean {
  return getB2Config() !== null;
}

function regionFromEndpoint(endpoint: string): string {
  const m = endpoint.match(/s3\.([a-z0-9-]+)\.backblazeb2\.com/);
  return m ? m[1] : "us-west-000";
}

function hostFromEndpoint(endpoint: string): string {
  return endpoint.replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

function sha256Hex(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

// Sign and send one S3 request (PUT or DELETE) to B2.
async function b2Request(
  method: "PUT" | "DELETE",
  key: string,
  body: Buffer | null,
  contentType: string,
  cfg: B2Config
): Promise<Response> {
  const region = regionFromEndpoint(cfg.endpoint);
  const host = hostFromEndpoint(cfg.endpoint);
  const encodedKey = key
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  const url = `${cfg.endpoint}/${cfg.bucket}/${encodedKey}`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body ?? Buffer.alloc(0));
  const canonicalUri = `/${cfg.bucket}/${encodedKey}`;
  const canonicalHeaders = `host:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = [method, canonicalUri, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256Hex(Buffer.from(canonicalRequest, "utf8"))].join("\n");
  const kDate = hmac(`AWS4${cfg.applicationKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, "s3");
  const kSigning = hmac(kService, "aws4_request");
  const signature = hmac(kSigning, stringToSign).toString("hex");
  const authorization = `AWS4-HMAC-SHA256 Credential=${cfg.keyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const headers: Record<string, string> = {
    Authorization: authorization,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (contentType) headers["Content-Type"] = contentType;
  return fetch(url, { method, headers, body: body ? new Uint8Array(body) : undefined });
}

function extForContentType(contentType: string): string {
  if (contentType === "image/png") return "png";
  if (contentType === "image/webp") return "webp";
  if (contentType === "image/gif") return "gif";
  return "jpg";
}

// Upload an image buffer to B2 and return its public URL.
// kind is one of "homepage" | "doctors" | "staff".
export async function uploadToB2(buf: Buffer, contentType: string, kind: string): Promise<string> {
  const cfg = getB2Config();
  if (!cfg) throw new Error("Backblaze B2 is not set up. Add the B2 keys in Vercel first.");
  const ext = extForContentType(contentType);
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const key = `amc/photos/${kind}/${day}-${randomBytes(8).toString("hex")}.${ext}`;
  const res = await b2Request("PUT", key, buf, contentType, cfg);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Backblaze B2 upload failed (HTTP ${res.status}). ${text.slice(0, 200)}`);
  }
  return b2PublicUrl(key, cfg);
}

// Public URL for a stored object key.
export function b2PublicUrl(key: string, cfg?: B2Config | null): string {
  const c = cfg ?? getB2Config();
  if (!c) return "";
  if (c.publicUrl) return `${c.publicUrl}/${key}`;
  return `${c.endpoint}/${c.bucket}/${key}`;
}

// The B2 object key for a stored public URL, or null if the URL is
// not a B2 URL from this bucket.
export function b2KeyFromUrl(url: string): string | null {
  const cfg = getB2Config();
  if (!url || !cfg) return null;
  if (cfg.publicUrl && url.startsWith(cfg.publicUrl + "/")) {
    return url.slice(cfg.publicUrl.length + 1);
  }
  const prefix = `${cfg.endpoint}/${cfg.bucket}/`;
  if (url.startsWith(prefix)) return url.slice(prefix.length);
  const marker = `/${cfg.bucket}/`;
  const i = url.indexOf(marker);
  if (url.includes(".backblazeb2.com") && i >= 0) return url.slice(i + marker.length);
  return null;
}

export function isB2Url(url: string): boolean {
  return b2KeyFromUrl(url) !== null;
}

// Delete a photo from B2 by its public URL. Best effort: returns
// false (never throws) when the URL is not a B2 URL or the delete
// fails, so a photo replacement is never blocked by the delete.
export async function deleteFromB2(url: string): Promise<boolean> {
  const cfg = getB2Config();
  const key = b2KeyFromUrl(url);
  if (!cfg || !key) return false;
  try {
    const res = await b2Request("DELETE", key, null, "", cfg);
    return res.ok;
  } catch {
    return false;
  }
}
