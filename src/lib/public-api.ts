import "server-only";
import { NextResponse } from "next/server";

/** CORS for the public API, restricted to PUBLIC_API_ORIGINS (comma separated, or "*"). */
export function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = (process.env.PUBLIC_API_ORIGINS || "*").split(",").map((s) => s.trim()).filter(Boolean);
  const allow = allowed.includes("*") ? "*" : origin && allowed.includes(origin) ? origin : "";
  return {
    ...(allow ? { "Access-Control-Allow-Origin": allow } : {}),
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

export function json(req: Request, data: unknown, init: { status?: number; cache?: boolean } = {}) {
  return NextResponse.json(data, {
    status: init.status ?? 200,
    headers: {
      ...corsHeaders(req.headers.get("origin")),
      "Cache-Control": init.cache === false ? "no-store" : "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}

export function options(req: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(req.headers.get("origin")) });
}
