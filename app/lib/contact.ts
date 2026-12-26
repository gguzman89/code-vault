// Contact form shared contract: used by the client form and the /api/contacto Route Handler.
// Must not read environment variables: the client bundle imports it.

export const CONTACT_FROM = "Arcade Vault <onboarding@resend.dev>";
export const CONTACT_TO = "ggtpi0gabriel@gmail.com";

export const CONTACT_LIMITS = { name: 80, email: 254, message: 2000 } as const;

export type ContactInput = {
  name: string;
  email: string;
  message: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns the trimmed input, or an error message in Spanish. Extra fields (like `token`) are ignored.
export function validateContact(
  body: unknown,
): { ok: true; data: ContactInput } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Completa todos los campos." };
  }
  const { name, email, message } = body as Record<string, unknown>;
  if (typeof name !== "string" || typeof email !== "string" || typeof message !== "string") {
    return { ok: false, error: "Completa todos los campos." };
  }

  const data: ContactInput = { name: name.trim(), email: email.trim(), message: message.trim() };

  if (!data.name || !data.email || !data.message) {
    return { ok: false, error: "Completa todos los campos." };
  }
  if (!EMAIL_RE.test(data.email)) {
    return { ok: false, error: "Correo electrónico inválido." };
  }
  if (data.name.length > CONTACT_LIMITS.name) {
    return { ok: false, error: "El nombre es demasiado largo." };
  }
  if (data.email.length > CONTACT_LIMITS.email) {
    return { ok: false, error: "El correo es demasiado largo." };
  }
  if (data.message.length > CONTACT_LIMITS.message) {
    return { ok: false, error: "El mensaje es demasiado largo." };
  }
  return { ok: true, data };
}
