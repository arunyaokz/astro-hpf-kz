import { runAmoebaSimulation } from "./amoeba-engine";
import { AMOEBA_BASELINES, CEO_HYPOTHESES, GLOSSARY_TERMS, VALUES_STORIES } from "./data";
import { runSntComplianceAudit } from "./snt-compliance";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const MAX_BODY_BYTES = 8192;

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: JSON_HEADERS,
  });
}

async function readJsonBody(request: Request): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; response: Response }> {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return { ok: false, response: jsonResponse({ error: "Payload too large" }, 413) };
  }
  let raw = "";
  try {
    raw = await request.text();
  } catch {
    return { ok: false, response: jsonResponse({ error: "Unable to read body" }, 400) };
  }
  if (raw.length > MAX_BODY_BYTES) {
    return { ok: false, response: jsonResponse({ error: "Payload too large" }, 413) };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, response: jsonResponse({ error: "JSON object required" }, 400) };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, response: jsonResponse({ error: "Invalid JSON" }, 400) };
  }
}

export async function handleCorridorOsApi(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/_hpf/corridor-os/")) {
    return null;
  }

  if (url.pathname === "/_hpf/corridor-os/snapshot") {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }
    return jsonResponse({
      engine: "HPF-KZ-Corridor-OS/v1+v2",
      readOnlyBoundary: true,
      salaryPrivacyEnforced: true,
      glossaryCount: GLOSSARY_TERMS.length,
      storiesCount: VALUES_STORIES.length,
      hypothesesCount: CEO_HYPOTHESES.length,
      amoebaUnits: AMOEBA_BASELINES,
    });
  }

  if (url.pathname === "/_hpf/corridor-os/snt-audit") {
    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const result = runSntComplianceAudit(parsed.data);
    return jsonResponse(result, 200);
  }

  if (url.pathname === "/_hpf/corridor-os/amoeba-sim") {
    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const result = runAmoebaSimulation(parsed.data);
    return jsonResponse(result, 200);
  }

  return jsonResponse({ error: "Not found" }, 404);
}
