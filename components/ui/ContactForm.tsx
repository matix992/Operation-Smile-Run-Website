"use client";

import { useState } from "react";
import { Icon } from "./Icon";

type Fields = Record<string, string>;

export function ContactForm({
  token,
  initialType,
  entry,
  correctionTypes,
}: {
  token: string;
  initialType: "contacto" | "correccion";
  entry: { id: string; label: string; bib: string } | null;
  correctionTypes: Record<string, string>;
}) {
  const [type, setType] = useState(initialType);
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Fields>({});

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("sending");
    setErrors({});
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/contacto", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(fd.entries())),
      });
      const body = (await res.json()) as { ok: boolean; message: string; fields?: Fields };
      setMessage(body.message);
      setErrors(body.fields ?? {});
      setState(body.ok ? "ok" : "error");
      if (!body.ok && body.fields) {
        const first = Object.keys(body.fields)[0];
        if (first) document.getElementById(`c-${first}`)?.focus();
      }
    } catch {
      setMessage("No pudimos enviar tu solicitud. Revisa tu conexión e inténtalo de nuevo.");
      setState("error");
    }
  };

  if (state === "ok") {
    return (
      <div className="notice notice--success" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
        <Icon name="check" size="s" />
        <span>{message}</span>
      </div>
    );
  }

  const err = (k: string) =>
    errors[k] ? (
      <span id={`c-${k}-err`} className="field__error">
        {errors[k]}
      </span>
    ) : null;
  const a11y = (k: string) => ({ "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `c-${k}-err` : undefined });

  return (
    <form className="form" action="/api/contacto" method="post" onSubmit={onSubmit} noValidate>
      <input type="hidden" name="token" value={token} />
      {entry ? <input type="hidden" name="entrada" value={entry.id} /> : null}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="c-sitio">No completar este campo</label>
        <input id="c-sitio" name="sitio_web" tabIndex={-1} autoComplete="off" />
      </div>

      <fieldset className="field" style={{ border: 0, padding: 0 }}>
        <legend className="field__label">Tipo de mensaje</legend>
        <div className="pills" style={{ marginTop: "var(--space-1)" }}>
          {(["correccion", "contacto"] as const).map((t) => (
            <label key={t} className="check" style={{ alignItems: "center" }}>
              <input type="radio" name="tipo" value={t} checked={type === t} onChange={() => setType(t)} />
              {t === "correccion" ? "Corrección de resultado" : "Consulta general"}
            </label>
          ))}
        </div>
      </fieldset>

      {type === "correccion" && entry ? (
        <p className="notice">
          <Icon name="flag" size="s" />
          <span>
            Resultado: <strong>{entry.label}</strong>
          </span>
        </p>
      ) : null}

      <div className="form__row">
        <div className="field">
          <label className="field__label" htmlFor="c-nombre">
            Tu nombre
          </label>
          <input id="c-nombre" name="nombre" className="input" autoComplete="name" required maxLength={120} {...a11y("nombre")} />
          {err("nombre")}
        </div>
        <div className="field">
          <label className="field__label" htmlFor="c-email">
            Correo electrónico
          </label>
          <input id="c-email" name="email" type="email" className="input" autoComplete="email" required maxLength={200} {...a11y("email")} />
          {err("email")}
        </div>
      </div>

      {type === "correccion" ? (
        <div className="form__row">
          <div className="field">
            <label className="field__label" htmlFor="c-correccion">
              ¿Qué dato es incorrecto?
            </label>
            <select id="c-correccion" name="correccion" className="select" defaultValue="" required {...a11y("correccion")}>
              <option value="" disabled>
                Elige una opción
              </option>
              {Object.entries(correctionTypes).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            {err("correccion")}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="c-dorsal">
              Número de dorsal
            </label>
            <input id="c-dorsal" name="dorsal" className="input" inputMode="numeric" defaultValue={entry?.bib ?? ""} maxLength={6} {...a11y("dorsal")} />
            {err("dorsal")}
          </div>
        </div>
      ) : (
        <div className="field">
          <label className="field__label" htmlFor="c-asunto">
            Asunto
          </label>
          <input id="c-asunto" name="asunto" className="input" maxLength={160} />
        </div>
      )}

      <div className="field">
        <label className="field__label" htmlFor="c-mensaje">
          Mensaje
        </label>
        <textarea id="c-mensaje" name="mensaje" className="textarea" required maxLength={4000} {...a11y("mensaje")} />
        <span className="field__hint">
          {type === "correccion" ? "Indica el dato correcto y, si puedes, cómo comprobarlo (por ejemplo, una foto en la meta)." : "Escribe tu consulta."}
        </span>
        {err("mensaje")}
      </div>

      <label className="check">
        <input type="checkbox" name="privacidad" value="si" required {...a11y("privacidad")} />
        <span>
          Acepto que la organización use estos datos solo para responder mi solicitud (<a href="/privacidad">aviso de privacidad</a>).
        </span>
      </label>
      {err("privacidad")}

      {state === "error" ? (
        <p className="notice notice--error" role="alert">
          <Icon name="alert" size="s" />
          <span>{message}</span>
        </p>
      ) : null}

      <div>
        <button type="submit" className="btn btn--primary" disabled={state === "sending"}>
          {state === "sending" ? "Enviando…" : type === "correccion" ? "Enviar solicitud de corrección" : "Enviar mensaje"}
        </button>
      </div>
    </form>
  );
}
