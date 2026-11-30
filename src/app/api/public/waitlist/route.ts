import { db } from "@/lib/db";
import { json, options } from "@/lib/public-api";

export const dynamic = "force-dynamic";
export const OPTIONS = options;

// Basic per-IP throttle. Per-instance only — put a WAF/rate limiter in front for serious abuse protection.
const hits = new Map<string, number[]>();
function throttled(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 10;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (throttled(ip)) return json(req, { error: "Too many requests, try again in a minute" }, { status: 429, cache: false });

  let body: Record<string, unknown> = {};
  const type = req.headers.get("content-type") ?? "";
  try {
    body = type.includes("application/json") ? await req.json() : Object.fromEntries(await req.formData());
  } catch {
    return json(req, { error: "Invalid request body" }, { status: 400, cache: false });
  }

  // Honeypot: real users never fill a hidden "website" field.
  if (typeof body.website === "string" && body.website) return json(req, { ok: true }, { cache: false });

  const email = String(body.email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return json(req, { error: "Please enter a valid email address" }, { status: 400, cache: false });
  }
  const name = String(body.name ?? "").trim().slice(0, 100);
  const source = String(body.source ?? "website").trim().slice(0, 50) || "website";

  // Idempotent: re-signing up is a success, without revealing whether the email existed.
  await db.subscriber.upsert({ where: { email }, create: { email, name, source }, update: {} });
  return json(req, { ok: true }, { cache: false });
}
