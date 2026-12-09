/**
 * Contact & correction requests. Requests are delivered privately and NEVER
 * modify published results: an organizer reviews them and, if approved, adds
 * an entry to data/corrections.json and republishes.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

export const CORRECTION_TYPES = {
  nombre: "Nombre incorrecto",
  dorsal: "Dorsal incorrecto",
  categoria: "Categoría o género incorrecto",
  tiempo: "Tiempo incorrecto",
  faltante: "Mi resultado no aparece",
  retiro: "Retirar o abreviar mi resultado",
  otro: "Otro",
} as const;

export type DeliveryMode = "none" | "webhook" | "file";

let warnedNoSecret = false;

export function deliveryMode(): DeliveryMode {
  const m = process.env.CONTACT_DELIVERY;
  // Without its own secret the anti-spam token would be signed with the public
  // development fallback (anyone could forge it): keep the form off in production.
  if (process.env.NODE_ENV === "production" && !process.env.CONTACT_FORM_SECRET && (m === "webhook" || m === "file")) {
    if (!warnedNoSecret) console.warn("[contacto] CONTACT_FORM_SECRET no está definida: el formulario queda desactivado.");
    warnedNoSecret = true;
    return "none";
  }
  if (m === "webhook" && process.env.CONTACT_WEBHOOK_URL) return "webhook";
  if (m === "file") return "file";
  return "none";
}

/** Removes control characters (keeps newlines/tabs) and trims. */
export function sanitize(s: string): string {
  return s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

const text = (max: number) => z.string().transform(sanitize).pipe(z.string().max(max));

export const ContactRequest = z
  .object({
    tipo: z.enum(["contacto", "correccion"]),
    nombre: text(120).pipe(z.string().min(2, "Escribe tu nombre.")),
    email: text(200).pipe(z.email("Escribe un correo electrónico válido.")),
    asunto: text(160).optional().default(""),
    mensaje: text(4000).pipe(z.string().min(10, "Cuéntanos un poco más (mínimo 10 caracteres).")),
    correccion: z.enum(Object.keys(CORRECTION_TYPES) as [keyof typeof CORRECTION_TYPES, ...(keyof typeof CORRECTION_TYPES)[]]).optional(),
    entrada: text(40).optional().default(""),
    dorsal: text(10).optional().default(""),
    privacidad: z.literal("si", { error: "Debes aceptar el aviso de privacidad." }),
  })
  .superRefine((v, ctx) => {
    if (v.tipo === "correccion" && !v.correccion) ctx.addIssue({ code: "custom", path: ["correccion"], message: "Elige qué dato quieres corregir." });
    if (v.dorsal && !/^\d{1,6}$/.test(v.dorsal)) ctx.addIssue({ code: "custom", path: ["dorsal"], message: "El dorsal debe ser un número." });
  });
export type ContactRequest = z.infer<typeof ContactRequest>;

// ------------------------------------------------------------- anti-spam
const SECRET = process.env.CONTACT_FORM_SECRET ?? "local-dev-only-secret";
const MIN_FILL_MS = 3000;
const MAX_AGE_MS = 6 * 60 * 60 * 1000;

/** Signed timestamp embedded in the form; rejects instant bot submissions and replays of very old forms. */
export function formToken(now = Date.now()): string {
  const sig = createHmac("sha256", SECRET).update(String(now)).digest("hex").slice(0, 24);
  return `${now}.${sig}`;
}

export function checkFormToken(token: string | undefined, now = Date.now()): "ok" | "too-fast" | "invalid" {
  if (!token) return "invalid";
  const [ts, sig] = token.split(".");
  if (!ts || !sig) return "invalid";
  const expected = createHmac("sha256", SECRET).update(ts).digest("hex").slice(0, 24);
  if (expected.length !== sig.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return "invalid";
  const age = now - Number(ts);
  if (age < MIN_FILL_MS) return "too-fast";
  if (age > MAX_AGE_MS) return "invalid";
  return "ok";
}

/** In-memory sliding window per client (best effort on serverless; complements the token and honeypot). */
const hits = new Map<string, number[]>();
export function rateLimited(key: string, limit = 5, windowMs = 10 * 60 * 1000, now = Date.now()): boolean {
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= limit) {
    hits.set(key, list);
    return true;
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

// ------------------------------------------------------------- delivery
export async function deliver(req: ContactRequest & { entryLabel?: string | null }, meta: { receivedAt: string }): Promise<void> {
  const payload = { ...req, recibido: meta.receivedAt };
  const mode = deliveryMode();
  if (mode === "webhook") {
    const res = await fetch(process.env.CONTACT_WEBHOOK_URL!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.CONTACT_WEBHOOK_SECRET ? { "X-Webhook-Secret": process.env.CONTACT_WEBHOOK_SECRET } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`webhook ${res.status}`);
    return;
  }
  if (mode === "file") {
    const dir = path.join(process.cwd(), "data/private/requests");
    await mkdir(dir, { recursive: true });
    const name = `${meta.receivedAt.replace(/[:.]/g, "-")}_${req.tipo}_${Math.random().toString(36).slice(2, 8)}.json`;
    await writeFile(path.join(dir, name), JSON.stringify(payload, null, 2), "utf8");
    return;
  }
  throw new Error("delivery-not-configured");
}
