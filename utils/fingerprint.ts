import { crypto } from "https://deno.land/std@0.224.0/crypto/mod.ts";
export function generateFingerprint(req: Request): string {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const userAgent = req.headers.get("user-agent") || "";
  const acceptLang = req.headers.get("accept-language") || "";
  const data = `${ip}|${userAgent}|${acceptLang}`;
  return bufferToHex(crypto.subtle.digestSync("SHA-256", new TextEncoder().encode(data)));
}
function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}
