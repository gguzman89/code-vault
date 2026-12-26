import { Resend } from "resend";
import { CONTACT_FROM, CONTACT_TO, validateContact } from "@/app/lib/contact";

const SEND_ERROR = "No se pudo enviar el mensaje. Intenta de nuevo.";

function fail(status: number, error: string) {
  return Response.json({ ok: false, error }, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Solicitud inválida.");
  }

  const result = validateContact(body);
  if (!result.ok) return fail(400, result.error);
  const { name, email, message } = result.data;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[contacto] RESEND_API_KEY is not set");
    return fail(500, SEND_ERROR);
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: CONTACT_FROM,
    to: CONTACT_TO,
    replyTo: email,
    subject: `[Arcade Vault] Mensaje de ${name}`,
    text: `Nombre: ${name}\nCorreo: ${email}\nMensaje:\n${message}`,
  });

  if (error) {
    console.error("[contacto] Resend error:", error);
    return fail(500, SEND_ERROR);
  }

  return Response.json({ ok: true });
}
