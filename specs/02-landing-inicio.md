# SPEC 02 — Página de inicio (landing)

> **Estado:** Implemented
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-18
> **Objetivo:** Reemplazar `/` por la landing de `references/templates/home-about/home.jsx` y mover la Biblioteca a `/biblioteca`, con datos ficticios y estilos portados del template.

## Por qué existe esta spec

Hoy `/` muestra la Biblioteca directamente.
El template nuevo (`references/templates/home-about/`) agrega una landing de marketing como entrada al sitio y un navbar con "Inicio".
La Biblioteca pasa a su propia ruta para dejar `/` a la landing.
Los datos de actividad siguen detrás de funciones async, igual que en SPEC 01, para migrar a base de datos sin tocar la pantalla.

## Alcance

**Dentro:**

- Landing en `/` (`app/page.tsx`) con las secciones del template, en este orden:
  - Hero: silhouettes pixel flotantes, eyebrow "▸ INSERTA UNA MONEDA_", título de 3 líneas, subtítulo, CTAs "▶ EXPLORAR JUEGOS" (a `/biblioteca`) y "✦ CREAR CUENTA" (a `/login`), indicador "DESLIZA ▼".
  - `// 01 ¿POR QUÉ ARCADE VAULT?`: 4 feature cards con íconos pixel SVG.
  - `// 02 JUEGOS DISPONIBLES AHORA`: rail de 6 mini cards (link a `/juegos/[id]`) y botón "VER TODOS LOS JUEGOS →" (a `/biblioteca`).
  - Stats: "12+ JUEGOS", "MILES DE PARTIDAS", "GLOBAL RANKING" (literales del template).
  - `// 03 ACTIVIDAD EN VIVO`: ticker "ÚLTIMAS PUNTUACIONES" (7 filas) y "TOP JUGADORES · HOY" (5 filas con barra) con link "VER SALÓN →" (a `/salon`).
  - `// 04 PRECIOS`: tarjeta "JUGADOR VAULT" con botón "EMPEZAR GRATIS →" (a `/login`) y 3 FAQ. Copy literal del template.
  - CTA final "¿LISTO PARA JUGAR?" con botón "INSERTAR MONEDA →" (a `/biblioteca`).
- Animación `reveal` al hacer scroll (IntersectionObserver en componente client).
- `prefers-reduced-motion: reduce`: secciones `reveal` visibles sin transición; silhouettes, `pulse` y flecha "DESLIZA" sin animación.
- Copy de la feature card "JUEGOS CLÁSICOS" con juegos propios: "Bloque Buster, Caída, Serpentina y muchos más. Los mejores arcades de todos los tiempos en un solo lugar."
- Mover la Biblioteca de `/` a `/biblioteca` (`app/biblioteca/page.tsx`), sin cambios visuales.
- Navbar: agregar link "Inicio" (a `/`) antes de "Biblioteca" en barra y panel móvil; "Biblioteca" apunta a `/biblioteca`.
- Actualizar links internos que hoy apuntan a `/` como Biblioteca (detalle "VOLVER AL VAULT", salón "VOLVER A LA BIBLIOTECA") hacia `/biblioteca`.
- Portar a `app/globals.css` solo los bloques de Inicio de `references/templates/home-about/styles.css`: `HOME PAGE` (líneas 930–1069, incluye `reveal`), `ACTIVITY` (1621–1671) y `PRICING` (1672–fin, sin duplicar `fade-in`, `slide-in`, `spinner` ya existentes).
- Nuevas funciones de datos ficticios en `app/data/activity.ts`.

**Fuera de alcance (specs futuras):**

- Página "Acerca de" y formulario de contacto (`about.jsx`), link "Acerca de" en el navbar y sus estilos (`ABOUT PAGE`).
- Estilos `GAMEPAD` y `Theme variants` del template.
- Actividad real o en tiempo real (polling, websockets); el ticker es estático.
- Abrir `/login` directamente en la tab "CREAR CUENTA".
- Calcular stats desde datos reales.
- Nombre de usuario en el navbar, sesión y persistencia.
- Cambios visuales en la Biblioteca, detalle, reproductor, acceso o salón.

## Modelo de datos

El rail usa `getGames()` existente (`app/data/games.ts`) y toma los primeros 6.
Actividad y top jugadores son nuevos, con los valores literales de `home.jsx`.

```ts
// app/data/activity.ts
import type { GameColor } from "./games";

export type RecentScore = {
  player: string;    // "NEONFOX"
  gameTitle: string; // "Caída"
  score: number;     // 184220
  ago: string;       // "hace 2 min"
  color: GameColor;  // color neon del nombre
};

export type TopPlayer = {
  rank: number;   // 1-based
  player: string; // "NEONFOX"
  score: number;  // 312840
};

export async function getRecentScores(): Promise<RecentScore[]>; // 7 filas
export async function getTopPlayers(): Promise<TopPlayer[]>;     // 5 filas
```

Convenciones:

- Las funciones usan `"use cache"`, igual que `app/data/games.ts`.
- Números con `toLocaleString("es-ES")`.
- Ancho de barra del top: `100 - índice * 16` %, como el template.
- Feature cards, stats, precios y FAQ son copy estático dentro de los componentes; no van a `app/data/`.

## Estructura de archivos

```
app/
  page.tsx                        (reemplazado: landing)
  biblioteca/page.tsx             (nuevo: contenido actual de app/page.tsx)
  globals.css                     (modificado: bloques HOME, ACTIVITY, PRICING)
  data/activity.ts                (nuevo)
  juegos/[id]/page.tsx            (modificado: "VOLVER AL VAULT" a /biblioteca)
  _components/nav.tsx             (modificado: link Inicio, Biblioteca a /biblioteca)
  _components/hall-of-fame.tsx    (modificado: "VOLVER A LA BIBLIOTECA" a /biblioteca)
  _components/home/reveal.tsx       (client: IntersectionObserver, agrega clase "in")
  _components/home/silhouettes.tsx  (8 SVG pixel decorativos)
  _components/home/feature-icon.tsx (íconos GAMEPAD, FREE, TROPHY, ROCKET)
  _components/home/mini-card.tsx    (Link a /juegos/[id])
  _components/home/activity.tsx     (ticker + top jugadores)
  _components/home/pricing.tsx      (tarjeta + FAQ)
```

`app/page.tsx` es server component: llama `getGames()`, `getRecentScores()` y `getTopPlayers()` y compone las secciones.
Solo `reveal.tsx` es client.

## Plan de implementación

1. Mover Biblioteca: crear `app/biblioteca/page.tsx` con el contenido actual de `app/page.tsx`. Dejar `app/page.tsx` como placeholder mínimo. Prueba: `/biblioteca` muestra 8 tarjetas.
2. Navbar y links: en `nav.tsx` agregar sección `"inicio"` (activa solo en `/`), link "Inicio", "Biblioteca" a `/biblioteca` (activa en `/biblioteca` y `/juegos/*`). Cambiar links de detalle y salón a `/biblioteca`. Prueba: navegar por todos los links; clase `active` correcta.
3. Portar CSS: copiar bloques `HOME PAGE`, `ACTIVITY`, `PRICING` a `app/globals.css` dentro de la capa usada por el resto de componentes. Agregar regla `@media (prefers-reduced-motion: reduce)` para `.reveal`, `.home-silos .silo`, `.btn.pulse`, `.hero-scroll .arrow`. Prueba: `pnpm build` compila.
4. Crear `app/data/activity.ts` con tipos, datos literales y funciones. Prueba: `pnpm build` compila.
5. Hero y Por qué: crear `silhouettes.tsx`, `feature-icon.tsx`, `reveal.tsx`. Reemplazar `app/page.tsx` con hero y sección `// 01`. Prueba: `/` muestra hero; feature cards aparecen al hacer scroll.
6. Juegos y stats: crear `mini-card.tsx`; agregar sección `// 02` con `getGames().slice(0, 6)` y bloque de stats. Prueba: 6 mini cards; clic navega al detalle.
7. Actividad: crear `activity.tsx`; agregar sección `// 03`. Prueba: 7 filas en ticker, 5 en top, "VER SALÓN →" navega a `/salon`.
8. Precios y CTA final: crear `pricing.tsx`; agregar sección `// 04` y CTA final. Prueba: botones navegan a `/login` y `/biblioteca`.

## Criterios de aceptación

- [x] `pnpm build` termina sin errores.
- [ ] `pnpm lint` termina sin errores. (falla solo por `references/templates/*.jsx`, previo a esta spec; `app/` pasa limpio)
- [x] La consola no muestra errores ni warnings de hidratación en `/` y `/biblioteca`.
- [x] `/` muestra hero, secciones `// 01` a `// 04`, stats y CTA final, en ese orden.
- [x] `/` muestra 8 silhouettes decorativas con `aria-hidden="true"`.
- [x] Ningún texto de `/` menciona "Arkanoid", "Tetris" ni "Snake".
- [x] "▶ EXPLORAR JUEGOS", "VER TODOS LOS JUEGOS →" e "INSERTAR MONEDA →" navegan a `/biblioteca`.
- [x] "✦ CREAR CUENTA" y "EMPEZAR GRATIS →" navegan a `/login`.
- [x] El rail muestra 6 mini cards; clic en una navega a `/juegos/[id]` de ese juego.
- [x] El ticker muestra 7 filas y el top 5 filas; "VER SALÓN →" navega a `/salon`.
- [x] Stats muestran "12+", "MILES" y "GLOBAL".
- [x] Las secciones con `reveal` reciben la clase `in` al entrar en viewport.
- [x] Con `prefers-reduced-motion: reduce` las secciones son visibles sin scroll y las silhouettes no se mueven.
- [x] `/biblioteca` se ve igual que la `/` previa: buscador, chips y 8 tarjetas.
- [x] Navbar muestra "Inicio", "Biblioteca", "Salón de la Fama" en barra y panel móvil.
- [x] "Inicio" tiene clase `active` solo en `/`; "Biblioteca" en `/biblioteca` y `/juegos/*`.
- [x] "VOLVER AL VAULT" del detalle y "VOLVER A LA BIBLIOTECA" del salón navegan a `/biblioteca`.
- [x] Logo del navbar y botón de la 404 navegan a `/`.
- [x] Con ancho < 900px la grilla de actividad y la de precios pasan a 1 columna.
- [x] `app/globals.css` no contiene clases `about-*`, `contact-*` ni `gp-*`.

## Decisiones

- **Sí:** Biblioteca en `/biblioteca`. Coincide con el navbar del template y deja `/` a la landing.
- **No:** Biblioteca en `/juegos`. No pedido.
- **Sí:** "Acerca de" en spec aparte. Mantiene esta spec en una sola pantalla.
- **No:** mostrar link "Acerca de" antes de que exista la página. Daría 404.
- **Sí:** actividad y top detrás de `getRecentScores()` / `getTopPlayers()` en `app/data/`. Mismo patrón de SPEC 01; migrar a base de datos solo toca `app/data/`.
- **No:** arrays literales dentro del componente.
- **Sí:** copy con juegos propios en vez de marcas reales (Arkanoid, Tetris, Snake).
- **Sí:** stats literales ("12+"), aunque el catálogo tenga 8 juegos. Decisión del usuario.
- **No:** calcular stats desde `getGames()`.
- **Sí:** sección Precios con copy literal, aunque prometa features no implementadas. Coherente con el MVP visual.
- **Sí:** portar solo bloques CSS de Inicio. Las clases de about llegan con su spec.
- **Sí:** respetar `prefers-reduced-motion`. Accesibilidad.
- **Sí:** solo `reveal.tsx` es client. El resto queda en server components; menos JS en cliente.
- **Sí:** mini cards como `next/link`. Navegación nativa y prefetch.
- **Sí:** "DESLIZA ▼" en flujo normal, 48px debajo de los CTAs, en vez del `position: absolute; bottom: -20px` del template. En el template se superponía a los botones. Pedido del usuario.
- **Sí:** componentes de la landing en `app/_components/home/`. Agrupa piezas que solo usa `/`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Clases `.reveal` con `opacity: 0` dejan contenido invisible si el JS no corre | `reveal.tsx` agrega `in` en el primer efecto; regla de reduced-motion fuerza visible. Verificar con JS deshabilitado y documentar si queda oculto. |
| CSS del template no está en `@layer`; portar fuera de capa cambia precedencia frente a Tailwind | Pegar los bloques dentro de `@layer components`, como el resto de `globals.css`. |
| Keyframes o clases duplicadas al portar (`fadeIn`, `slideIn`, `spinpix`, `pulse`) | Portar solo los rangos indicados; buscar cada `@keyframes` en `globals.css` antes de agregarlo. |
| Links viejos a `/` como Biblioteca quedan sin actualizar | Buscar `href="/"` y `push("/")` en `app/` al cerrar el paso 2. |
| `toLocaleString` difiere entre servidor y cliente | Locale explícito `"es-ES"`. |
