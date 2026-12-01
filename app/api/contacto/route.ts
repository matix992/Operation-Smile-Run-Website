import { NextResponse, type NextRequest } from "next/server";
import { checkFormToken, ContactRequest, deliver, deliveryMode, rateLimited } from "@/lib/contact/contact";
import { getEntry } from "@/lib/data/results";
import { entryName } from "@/lib/data/labels";
import { getRaceConfig } from "@/config/event";

export const dynamic = "force-dynamic";

function wantsJson(req: NextRequest) {
  return (req.headers.get("accept") ?? "").includes("application/json");
}

function respond(req: NextRequest, status: number, body: { ok: boolean; message: string; fields?: Record<string, string> }) {
  if (wantsJson(req)) return NextResponse.json(body, { status });
  // No-JavaScript fallback: redirect back to the page with a status flag.
  const url = new URL("/contacto", req.url);
  url.searchParams.set(body.ok ? "enviado" : "error", "1");
  return NextResponse.redirect(url, 303);
}

export async function POST(req: NextRequest) {
  if (deliveryMode() === "none") {
    return respond(req, 503, { ok: false, message: "El envío en línea no está disponible en este momento." });
  }
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  if (rateLimited(ip)) {
    return respond(req, 429, { ok: false, message: "Recibimos demasiadas solicitudes desde tu conexión. Intenta de nuevo en unos minutos." });
  }

  let raw: Record<string, string> = {};
  try {
    const ct = req.headers.get("content-type") ?? "";
    if (ct.includes("application/json")) raw = (await req.json()) as Record<string, string>;
    else {
      const fd = await req.formData();
      raw = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));
    }
  } catch {
    return respond(req, 400, { ok: false, message: "No pudimos leer el formulario." });
  }

  // Honeypot: real people never fill this hidden field. Pretend success to bots.
  if (raw.sitio_web) return respond(req, 200, { ok: true, message: "Solicitud recibida." });
  const token = checkFormToken(raw.token);
  if (token !== "ok") {
    return respond(req, 400, {
      ok: false,
      message: token === "too-fast" ? "El formulario se envió demasiado rápido. Espera unos segundos e inténtalo de nuevo." : "El formulario caducó. Recarga la página e inténtalo de nuevo.",
    });
  }

  const parsed = ContactRequest.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    return respond(req, 422, { ok: false, message: "Revisa los campos marcados.", fields });
  }

  const data = parsed.data;
  const entry = data.entrada ? getEntry(data.entrada) : undefined;
  if (data.entrada && !entry) {
    return respond(req, 422, { ok: false, message: "El resultado indicado no existe.", fields: { entrada: "Resultado no encontrado." } });
  }
  const entryLabel = entry ? `${entryName(entry)} · dorsal ${entry.bib} · ${getRaceConfig(entry.raceId)?.name} · ${entry.entryId}` : null;

  try {
    await deliver({ ...data, entryLabel }, { receivedAt: new Date().toISOString() });
  } catch {
    return respond(req, 502, { ok: false, message: "No pudimos enviar tu solicitud. Inténtalo de nuevo más tarde." });
  }
  return respond(req, 200, {
    ok: true,
    message:
      data.tipo === "correccion"
        ? "Recibimos tu solicitud de corrección. La organización la revisará; los resultados no cambian hasta que se verifique."
        : "Recibimos tu mensaje. Gracias por escribirnos.",
  });
}
