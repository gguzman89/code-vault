"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { CONTACT_LIMITS } from "@/app/lib/contact";

type FormState = { name: string; email: string; message: string };

const EMPTY: FormState = { name: "", email: "", message: "" };
const FALLBACK_ERROR = "No se pudo enviar el mensaje. Intenta de nuevo.";
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

// The "normal" widget is a fixed 300px wide; below this viewport width the form is narrower
// than that, so switch to the 150px "compact" widget instead of letting it get clipped.
const COMPACT_QUERY = "(max-width: 440px)";

function subscribeCompact(onChange: () => void) {
  const mql = window.matchMedia(COMPACT_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function useCompactWidget() {
  return useSyncExternalStore(
    subscribeCompact,
    () => window.matchMedia(COMPACT_QUERY).matches,
    () => false,
  );
}

// Contact form: shakes on empty fields, posts to /api/contacto with a Turnstile token,
// shows the VAULT-OS terminal on success.
export function ContactForm() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [sentName, setSentName] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileInstance>(undefined);
  const widgetSize = useCompactWidget() ? "compact" : "normal";

  const update = (field: keyof FormState) => (value: string) => setForm({ ...form, [field]: value });

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending || !token) return;
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }

    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/contacto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, token }),
      });
      const data: { ok?: boolean; error?: string } = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setSentName(form.name.trim());
      } else {
        setError(data.error ?? FALLBACK_ERROR);
      }
    } catch {
      setError(FALLBACK_ERROR);
    } finally {
      // Tokens are single-use: drop it and get a fresh one (the widget remounts after success).
      setToken(null);
      turnstileRef.current?.reset();
      setSending(false);
    }
  };

  const reset = () => {
    setSentName(null);
    setError(null);
    setForm(EMPTY);
  };

  return (
    <form className={"contact-form" + (shake ? " shake" : "")} onSubmit={onSubmit}>
      {sentName === null ? (
        <>
          <div className="field">
            <label htmlFor="contact-name">NOMBRE</label>
            <input
              id="contact-name"
              value={form.name}
              onChange={(e) => update("name")(e.target.value)}
              placeholder="px_kai"
              maxLength={CONTACT_LIMITS.name}
            />
          </div>
          <div className="field">
            <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
            <input
              id="contact-email"
              type="email"
              value={form.email}
              onChange={(e) => update("email")(e.target.value)}
              placeholder="jugador@vault.gg"
              maxLength={CONTACT_LIMITS.email}
            />
          </div>
          <div className="field">
            <label htmlFor="contact-message">MENSAJE</label>
            <textarea
              id="contact-message"
              rows={5}
              value={form.message}
              onChange={(e) => update("message")(e.target.value)}
              placeholder="Cuéntanos qué tienes en mente…"
              maxLength={CONTACT_LIMITS.message}
            ></textarea>
          </div>
          <div style={{ marginBottom: 12 }}>
            <Turnstile
              // Turnstile can't change size in place: remount on size change; the new widget issues a new token.
              key={widgetSize}
              ref={turnstileRef}
              siteKey={TURNSTILE_SITE_KEY}
              options={{ theme: "dark", size: widgetSize }}
              onSuccess={setToken}
              onExpire={() => setToken(null)}
              onError={() => setToken(null)}
            />
          </div>
          {error && (
            <p className="contact-error" role="alert">
              [ERR] {error}
            </p>
          )}
          <button className="btn xl press" type="submit" style={{ width: "100%" }} disabled={sending || !token}>
            {sending ? "▶  ENVIANDO…" : "▶  ENVIAR MENSAJE"}
          </button>
        </>
      ) : (
        <div className="terminal-success">
          <div className="term-bar">
            <span className="dot r"></span>
            <span className="dot y"></span>
            <span className="dot g"></span>
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {sentName.toUpperCase()}.
              <span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button className="btn ghost" type="button" onClick={reset}>
                ENVIAR OTRO MENSAJE
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
