# SPEC 03 — Página Acerca de y contacto por correo (Resend)

> **Estado:** Implemented
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-23
> **Objetivo:** Portar `references/templates/home-about/about.jsx` a `/acerca` y hacer que su formulario de contacto, protegido con Cloudflare Turnstile, envíe un correo real al equipo mediante un Route Handler que usa Resend.

## Por qué existe esta spec

SPEC 02 dejó fuera la página "Acerca de", su link en el navbar y sus estilos.
El template simula el envío: muestra la terminal de éxito sin llamar a ningún servidor.
Esta spec porta la pantalla tal cual y reemplaza la simulación por un envío real con Resend, agregando los estados que el template no tiene (enviando y error).
Como el endpoint es público, se protege con un captcha (Cloudflare Turnstile) verificado en el servidor antes de enviar.

## Alcance

**Dentro:**

- Página `/acerca` (`app/acerca/page.tsx`) con el contenido literal de `about.jsx`, en este orden:
  - Hero: kicker "▸ ACERCA DE", título "ACERCA DE ARCADE VAULT", párrafo de misión, fila de 3 highlights con íconos pixel (HEART magenta, BROWSER cyan, PLANT green).
  - Divider decorativo con 24 pixels parpadeantes (`aria-hidden="true"`, con `reveal`).
  - Sección contacto (con `reveal`): kicker "▸ CONTACTO", título "CONTÁCTANOS", subtítulo, 3 tips con LED, formulario.
- Formulario con campos NOMBRE, CORREO ELECTRÓNICO, MENSAJE y botón "▶  ENVIAR MENSAJE", placeholders literales del template.
- Captcha Cloudflare Turnstile visible (modo managed, tema `dark`) entre MENSAJE y el botón, con `@marsidev/react-turnstile`.
- El botón "▶  ENVIAR MENSAJE" queda deshabilitado hasta que el widget entrega un token.
- Verificación del token en el servidor contra `https://challenges.cloudflare.com/turnstile/v0/siteverify` antes de enviar el correo; si falla, no se envía nada.
- Validación en cliente igual al template: si algún campo está vacío tras `trim`, animación `shake` de 400ms y no se envía.
- Estado enviando: botón deshabilitado con texto "▶  ENVIANDO…" mientras dura el `fetch`.
- Estado éxito: terminal `VAULT-OS // TERMINAL` literal del template con el nombre en mayúsculas y botón "ENVIAR OTRO MENSAJE" que limpia el formulario.
- Estado error: línea inline sobre el botón con el texto `[ERR] ` + mensaje; los datos del formulario se conservan y el widget Turnstile se resetea (el token es de un solo uso).
- Route Handler `POST /api/contacto` (`app/api/contacto/route.ts`) que valida y envía un correo con Resend.
- Validación en servidor sin dependencias extra (ver Modelo de datos).
- Un único correo de texto plano al equipo, con `replyTo` = email del usuario.
- Constantes de remitente y destinatario en `app/lib/contact.ts`.
- Variables de entorno en `.env.local`: `RESEND_API_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`.
- Dependencias nuevas: `resend` y `@marsidev/react-turnstile`.
- Navbar: link "Acerca de" (a `/acerca`) después de "Salón de la Fama", en barra y panel móvil, con clase `active` en `/acerca`.
- Portar a `app/globals.css` el bloque `ABOUT PAGE` de `references/templates/home-about/styles.css` (líneas 1071–1146), dentro de `@layer components`, sin duplicar `@keyframes blink`.
- Estilos nuevos mínimos para la línea de error (`.contact-error`) y el botón deshabilitado.
- `prefers-reduced-motion: reduce`: sin animación en `.div-pixels span`, `.contact-form.shake` y `.term-body .caret`.

**Fuera de alcance (specs futuras):**

- Correo de confirmación al usuario.
- Honeypot y rate limit.
- Captcha invisible o reCAPTCHA/hCaptcha.
- Dominio propio verificado en Resend y remitente distinto de `onboarding@resend.dev`.
- Remitente y destinatario configurables por variables de entorno.
- Plantillas HTML o React Email.
- Guardar los mensajes en base de datos.
- Estilos `GAMEPAD` y `Theme variants` del template.
- Cambios visuales en Inicio, Biblioteca, detalle, reproductor, acceso o salón.

## Modelo de datos

Highlights, tips y textos son copy estático dentro de los componentes; no van a `app/data/`.

```ts
// app/lib/contact.ts
export const CONTACT_FROM = "Arcade Vault <onboarding@resend.dev>";
export const CONTACT_TO = "<email de la cuenta Resend>"; // valor lo da el usuario en /spec-impl

export const CONTACT_LIMITS = { name: 80, email: 254, message: 2000 } as const;

export type ContactInput = {
  name: string;
  email: string;
  message: string;
};

// Devuelve el input normalizado (trim) o un mensaje de error en español.
export function validateContact(body: unknown):
  | { ok: true; data: ContactInput }
  | { ok: false; error: string };
```

Reglas de `validateContact`:

- `body` debe ser un objeto con `name`, `email`, `message` de tipo `string`.
- Tras `trim`, ninguno vacío → error "Completa todos los campos."
- Email contra regex simple `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` → error "Correo electrónico inválido."
- Longitudes ≤ `CONTACT_LIMITS` → error "El nombre/correo/mensaje es demasiado largo."

`validateContact` ignora campos extra (como `token`).

```ts
// app/lib/turnstile.ts (solo servidor)
// POST form-urlencoded a siteverify con secret = TURNSTILE_SECRET_KEY,
// response = token y remoteip = primera IP de x-forwarded-for (si existe).
// Devuelve true solo si siteverify responde { success: true }.
// Error de red o respuesta no-2xx → false (fail-closed).
export async function verifyTurnstile(token: string, ip?: string): Promise<boolean>;
```

Contrato HTTP de `POST /api/contacto`:

```ts
// Request: Content-Type: application/json
{ name: string; email: string; message: string; token: string }

// Orden: parsear JSON → validateContact → verifyTurnstile → enviar con Resend

// Respuestas
200 → { ok: true }
400 → { ok: false, error: string } // JSON inválido o validateContact falla
403 → { ok: false, error: "Verificación anti-bot fallida. Intenta de nuevo." }
      // token ausente, vacío, inválido, expirado o siteverify no responde
500 → { ok: false, error: "No se pudo enviar el mensaje. Intenta de nuevo." }
      // falta RESEND_API_KEY o TURNSTILE_SECRET_KEY, o Resend devuelve error; el detalle va a console.error
```

Claves de prueba oficiales de Turnstile para desarrollo (no son secretas):

- Site key que siempre pasa: `1x00000000000000000000AA`.
- Secret que siempre pasa: `1x0000000000000000000000000000000AA`.
- Secret que siempre falla: `2x0000000000000000000000000000000AA`.

Correo enviado:

- `from`: `CONTACT_FROM`.
- `to`: `CONTACT_TO`.
- `replyTo`: email del usuario.
- `subject`: `[Arcade Vault] Mensaje de {name}`.
- `text`: nombre, email y mensaje, uno por línea con etiqueta.

## Estructura de archivos

```
app/
  acerca/page.tsx                      (nuevo: server component, compone la página)
  api/contacto/route.ts                (nuevo: POST, valida y envía con Resend)
  lib/contact.ts                       (nuevo: constantes, tipos, validateContact)
  lib/turnstile.ts                     (nuevo: verifyTurnstile, solo servidor)
  globals.css                          (modificado: bloque ABOUT PAGE + error + reduced-motion)
  _components/nav.tsx                  (modificado: sección "acerca" y link "Acerca de")
  _components/home/reveal.tsx          (modificado: prop opcional aria-hidden)
  _components/about/highlight-icon.tsx (nuevo: SVG HEART, BROWSER, PLANT)
  _components/about/contact-form.tsx   (client: estados idle/enviando/éxito/error + widget Turnstile)
.env.local                             (local, gitignored: RESEND_API_KEY, NEXT_PUBLIC_TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY)
package.json                           (modificado: dependencias resend y @marsidev/react-turnstile)
```

Solo `contact-form.tsx` (y el `reveal.tsx` existente) son client.
La página reutiliza `Reveal` de SPEC 02 para el divider y la sección contacto.

## Plan de implementación

1. Ruta y navbar: crear `app/acerca/page.tsx` con placeholder mínimo. En `nav.tsx` agregar sección `"acerca"` y link "Acerca de" en barra y panel móvil. Prueba: `/acerca` carga; "Acerca de" tiene `active` solo ahí.
2. Portar CSS: copiar el bloque `ABOUT PAGE` (líneas 1071–1146) a `app/globals.css` dentro de `@layer components`, omitiendo `@keyframes blink` si ya existe. Agregar `.contact-error`, `.contact-form button:disabled` y la regla de reduced-motion. Prueba: `pnpm build` compila.
3. Hero: crear `highlight-icon.tsx`; en `page.tsx` renderizar hero, misión y 3 highlights. Prueba: `/acerca` muestra título y 3 highlights con íconos.
4. Divider y contacto estático: agregar prop `aria-hidden` a `Reveal`; renderizar divider y sección contacto con intro y tips. Prueba: ambos aparecen al hacer scroll; el divider tiene `aria-hidden="true"`.
5. Formulario sin red: crear `contact-form.tsx` con campos, shake para vacíos y terminal de éxito simulada (como el template). Prueba: vacío hace shake; completo muestra la terminal; "ENVIAR OTRO MENSAJE" limpia.
6. Lógica de contacto: instalar `resend` (`pnpm add resend`). Crear `app/lib/contact.ts` con constantes y `validateContact`. Leer `node_modules/next/dist/docs/` sobre Route Handlers antes del paso 7. Prueba: `pnpm build` compila.
7. Route Handler: crear `app/api/contacto/route.ts` con `POST` según el contrato. Prueba: `curl` con JSON válido devuelve 200 y llega el correo; con campo vacío devuelve 400; sin `RESEND_API_KEY` devuelve 500.
8. Conectar formulario: reemplazar el éxito simulado por `fetch("/api/contacto")`. Agregar estado enviando y línea de error. Prueba: envío real muestra la terminal; con la API key inválida aparece `[ERR]` y los datos se conservan.
9. Verificación en servidor: crear `app/lib/turnstile.ts` con `verifyTurnstile`; en `route.ts` exigir `token` y verificarlo antes de enviar. Prueba: `curl` sin token devuelve 403; con secret de prueba que siempre falla devuelve 403 y no llega correo.
10. Widget en cliente: instalar `@marsidev/react-turnstile`; renderizar el widget entre MENSAJE y el botón, deshabilitar el botón sin token, mandar `token` en el body y resetear el widget tras un error. Prueba: con claves de prueba que pasan, el envío llega; tras un `[ERR]` el widget se regenera y se puede reenviar.

## Criterios de aceptación

- [ ] `pnpm build` termina sin errores.
- [ ] `pnpm lint` termina sin errores en `app/`.
- [ ] La consola no muestra errores ni warnings de hidratación en `/acerca`.
- [ ] `/acerca` muestra hero, divider y sección contacto, en ese orden, con el copy literal de `about.jsx`.
- [ ] Los 3 highlights muestran íconos HEART, BROWSER y PLANT en magenta, cyan y green.
- [ ] El divider tiene 24 pixels y `aria-hidden="true"`.
- [ ] Divider y sección contacto reciben la clase `in` al entrar en viewport.
- [ ] Navbar muestra "Acerca de" después de "Salón de la Fama" en barra y panel móvil.
- [ ] "Acerca de" tiene clase `active` solo en `/acerca`.
- [ ] Enviar con algún campo vacío (o solo espacios) aplica `shake` y no hace ninguna request.
- [ ] Durante el envío el botón está deshabilitado y dice "▶  ENVIANDO…".
- [ ] Un envío válido llega como correo a `CONTACT_TO` con asunto `[Arcade Vault] Mensaje de {name}` y `replyTo` del usuario.
- [ ] Tras un envío exitoso se muestra la terminal con "GRACIAS, {NOMBRE}." en mayúsculas.
- [ ] "ENVIAR OTRO MENSAJE" vuelve al formulario con los 3 campos vacíos.
- [ ] El widget Turnstile aparece entre MENSAJE y el botón, con tema dark.
- [ ] Sin token de Turnstile el botón "▶  ENVIAR MENSAJE" está deshabilitado.
- [ ] `POST /api/contacto` sin `token` o con token inválido devuelve 403 y no envía correo.
- [ ] Con `TURNSTILE_SECRET_KEY` de prueba que siempre falla, el formulario muestra `[ERR] Verificación anti-bot fallida. Intenta de nuevo.` y conserva los datos.
- [ ] Tras cualquier `[ERR]` el widget se resetea y entrega un token nuevo.
- [ ] Tras "ENVIAR OTRO MENSAJE" el widget vuelve a generar token.
- [ ] Sin `TURNSTILE_SECRET_KEY` el endpoint devuelve 500 y la página `/acerca` sigue cargando.
- [ ] `TURNSTILE_SECRET_KEY` no aparece en ningún archivo versionado ni en el bundle del cliente.
- [ ] `POST /api/contacto` con email inválido devuelve 400 y `{ ok: false, error: "Correo electrónico inválido." }`.
- [ ] `POST /api/contacto` con mensaje de 2001 caracteres devuelve 400.
- [ ] `POST /api/contacto` con body no JSON devuelve 400.
- [ ] Sin `RESEND_API_KEY` el endpoint devuelve 500 y la página `/acerca` sigue cargando.
- [ ] Con error del servidor el formulario muestra `[ERR] ` + mensaje y conserva los datos escritos.
- [ ] `RESEND_API_KEY` no aparece en ningún archivo versionado ni en el bundle del cliente.
- [ ] Con ancho < 900px la grilla de contacto pasa a 1 columna; con < 820px los highlights pasan a 1 columna.
- [ ] Con `prefers-reduced-motion: reduce` los pixels del divider no parpadean y el formulario no hace shake.
- [ ] `app/globals.css` no contiene clases `gp-*` ni un segundo `@keyframes blink`.

## Decisiones

- **Sí:** ruta `/acerca`. Corta y consistente con `/salon` y `/biblioteca`.
- **No:** `/about` ni `/acerca-de`.
- **Sí:** Route Handler `POST /api/contacto` con `fetch` desde el cliente. Decisión del usuario; deja un endpoint reutilizable por otros clientes.
- **No:** Server Action con `useActionState`.
- **Sí:** solo un correo al equipo con `replyTo` del usuario. El equipo responde directo desde su cliente de correo.
- **No:** correo de confirmación al usuario. Requiere dominio verificado en Resend.
- **Sí:** texto plano. Sin dependencias de plantillas y sin riesgo de inyección HTML.
- **Sí:** `CONTACT_FROM` y `CONTACT_TO` como constantes en `app/lib/contact.ts`. Decisión del usuario.
- **Sí:** env vars `RESEND_API_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY`. Las secretas nunca se hardcodean; la site key es pública pero va en env para cambiarla por entorno.
- **No:** `CONTACT_TO_EMAIL` / `CONTACT_FROM_EMAIL` como env vars.
- **Pendiente:** valor de `CONTACT_TO`. Debe ser el email dueño de la cuenta Resend mientras se use `onboarding@resend.dev`; lo da el usuario al implementar.
- **Sí:** validación manual en servidor. Evita agregar zod por tres campos.
- **Sí:** cliente valida solo vacíos (como el template); formato y longitudes los valida el servidor.
- **Sí:** `maxLength` en los inputs igual a `CONTACT_LIMITS`. Evita el 400 por longitud en uso normal.
- **Sí:** captcha Cloudflare Turnstile. Gratis, sin tracking, casi siempre sin puzzle; trae claves de prueba oficiales. Agregado tras la primera versión del Draft a pedido del usuario.
- **No:** hCaptcha (puzzles de imágenes) ni reCAPTCHA v3 (tracking de Google y umbral de score).
- **Sí:** widget visible en modo managed. El usuario ve el estado del captcha.
- **No:** widget invisible.
- **Sí:** widget en tamaño `compact` (150×140) con viewport ≤ 440px y `normal` (300×65) por encima. El tamaño `normal` mide 300px fijos y en mobile el formulario es más angosto, así que se cortaba el logo de Cloudflare. Se remonta al cruzar el corte y emite un token nuevo. Agregado durante la implementación tras revisar el responsive.
- **No:** `size: "flexible"`. Su ancho mínimo también es 300px y en 375px se sigue cortando.
- **Sí:** `@marsidev/react-turnstile`. Maneja carga del script, reset y expiración del token.
- **No:** script manual con `window.turnstile`.
- **Sí:** fail-closed: si siteverify falla o no responde, 403 y no se envía. Decisión del usuario.
- **No:** fail-open ante caída de Cloudflare.
- **Sí:** validar campos antes del captcha. Un 400 no consume una verificación.
- **No:** honeypot ni rate limit en esta spec. Solo captcha, decisión del usuario.
- **Sí:** error inline `[ERR]` conservando datos. El template no tiene estado de error.
- **Sí:** botón "▶  ENVIANDO…" deshabilitado. Evita envíos duplicados.
- **Sí:** reutilizar `Reveal` de SPEC 02 con prop `aria-hidden` opcional. No duplicar el IntersectionObserver del template.
- **Sí:** componentes en `app/_components/about/`. Mismo criterio que `home/` en SPEC 02.
- **Sí:** mensaje 500 genérico al cliente y detalle en `console.error`. No exponer errores de Resend.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Bots que resuelven el captcha o abuso manual consumen la cuota de Resend | Turnstile filtra la mayoría. Honeypot o rate limit en spec futura. |
| Cloudflare caído o bloqueado (adblock, red corporativa) impide enviar | Aceptado (fail-closed). El `[ERR]` invita a reintentar. |
| Token de Turnstile es de un solo uso y expira a los 300s | Resetear el widget tras cada error y tras "ENVIAR OTRO MENSAJE"; la librería renueva el token al expirar. |
| Claves de prueba de Turnstile quedan en producción | Solo en `.env.local`; el deploy usa claves reales del dashboard de Cloudflare. |
| Con `onboarding@resend.dev` Resend rechaza destinatarios distintos al dueño de la cuenta | `CONTACT_TO` = email de la cuenta Resend. Dominio propio en spec futura. |
| `RESEND_API_KEY` ausente en otro entorno (deploy) | Endpoint responde 500 con mensaje genérico; la página sigue funcionando. Documentar la variable al desplegar. |
| Importar `resend` o las keys secretas desde un componente client las filtra al bundle | Solo `route.ts` importa `resend` y lee `RESEND_API_KEY`; solo `turnstile.ts` lee `TURNSTILE_SECRET_KEY`; `contact.ts` no lee env. |
| `@keyframes blink` o `shake` duplicados al portar CSS | Buscar cada `@keyframes` en `globals.css` antes de pegar. |
| CSS del template fuera de `@layer` cambia precedencia frente a Tailwind | Pegar dentro de `@layer components`, como SPEC 02. |
| Route Handlers en Next 16 con `cacheComponents` difieren de lo conocido | Leer `node_modules/next/dist/docs/` antes del paso 7; `POST` no se cachea. |

## Lo que **no** está en esta spec

- Correo de confirmación al usuario.
- Honeypot y rate limit.
- Dominio verificado y remitente propio.
- Plantillas HTML de correo.
- Persistencia de mensajes.

Cada uno, si llega, va en su propia spec.
