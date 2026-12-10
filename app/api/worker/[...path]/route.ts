/**
 * Proxy to the Python worker (SUPABASE_WORKFLOW.md §5).
 *
 * POST /api/worker/<path> → `${WORKER_URL}/<path>` with the user's JWT and the shared
 * secret. Only the contract's paths are forwarded, and bodies are validated first.
 * In demo mode it answers with fixtures instead (lib/demo/worker.ts).
 *
 * WORKER_URL and WORKER_SHARED_SECRET are server-only: never NEXT_PUBLIC_.
 */
import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/env";
import { demoWorker } from "@/lib/demo/worker";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  WORKER_ERROR_MESSAGES,
  isWorkerPath,
  workerBodies,
  type WorkerErrorBody,
} from "@/lib/worker/contract";

const WORKER_TIMEOUT_MS = 60_000;

function error(status: number, code: string, message = WORKER_ERROR_MESSAGES[status] ?? "Error.") {
  return NextResponse.json<WorkerErrorBody>({ error: code, message }, { status });
}

export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await context.params;
  const path = segments.join("/");
  if (!isWorkerPath(path)) return error(404, "not_found", "Unknown worker route.");

  const json: unknown = await request.json().catch(() => null);
  const parsed = workerBodies[path].safeParse(json);
  if (!parsed.success) {
    return error(
      400,
      "invalid_body",
      parsed.error.issues[0]?.message ?? "That request was not valid.",
    );
  }

  if (isDemoMode) {
    const simulate = Number(request.headers.get("x-demo-simulate")) || null;
    // A short pause so loading states are visible, like a real provider call.
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 600));
    const { status, body } = demoWorker(path, parsed.data, simulate);
    return NextResponse.json(body, { status });
  }

  const workerUrl = process.env.WORKER_URL;
  const secret = process.env.WORKER_SHARED_SECRET;
  if (!workerUrl || !secret) {
    return error(503, "worker_not_configured", "The search service is not configured yet.");
  }

  // Verify the session (getClaims checks the JWT), then forward the access token.
  const supabase = await getSupabaseServer();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims.sub) return error(401, "unauthenticated");
  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  if (!token) return error(401, "unauthenticated");

  let upstream: Response;
  try {
    upstream = await fetch(`${workerUrl.replace(/\/$/, "")}/${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
        "x-worker-secret": secret,
      },
      body: JSON.stringify(parsed.data),
      signal: AbortSignal.timeout(WORKER_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    return error(502, "worker_unreachable", "The search service did not answer. Please try again.");
  }

  const body: unknown = await upstream.json().catch(() => null);
  if (upstream.ok) return NextResponse.json(body, { status: upstream.status });

  // Pass the worker's plain-words error through; fill in a message if it sent none.
  const e = (body ?? {}) as Partial<WorkerErrorBody>;
  return error(
    upstream.status,
    e.error ?? "worker_error",
    e.message ??
      WORKER_ERROR_MESSAGES[upstream.status] ??
      "Something went wrong. Please try again.",
  );
}
