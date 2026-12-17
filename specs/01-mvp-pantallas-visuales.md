# SPEC 01 — MVP visual de Arcade Vault

> **Estado:** Implemented
> **Depende de:** —
> **Fecha:** 2026-12-17
> **Objetivo:** Portar a Next.js App Router las cinco pantallas de `references/templates/` (biblioteca, detalle, reproductor, acceso y salón de la fama) como interfaz visual con datos ficticios, sin juegos ni persistencia.

## Por qué existe esta spec

El prototipo de `references/templates/` es una SPA con hash-routing, React por CDN y `window` globals.
El proyecto necesita esas mismas pantallas como rutas reales de Next.js 16.
Los datos ficticios se aíslan detrás de funciones async para cambiarlos por una base de datos en una spec futura sin tocar las pantallas.

## Alcance

**Dentro:**

- Capa de datos ficticios en `app/data/` (juegos, categorías, jugadores, puntuaciones generadas con semilla).
- Layout común: navbar (con menú móvil hamburguesa) y footer, en `app/layout.tsx`.
- Pantalla Biblioteca en `/`: hero, buscador por nombre, chips de categoría, grilla de tarjetas con efecto tilt, estado "NO HAY RESULTADOS".
- Pantalla Detalle en `/juegos/[id]`: portada CSS, tags, descripción larga, stat-strip, botones "JUGAR AHORA" y "VOLVER AL VAULT", leaderboard top 10.
- Pantalla Reproductor en `/juegos/[id]/jugar`: placeholder estático con HUD de valores fijos, marco CRT con mensaje "PRÓXIMAMENTE" y botón "SALIR".
- Pantalla Acceso en `/login`: tabs "INICIAR SESIÓN" / "CREAR CUENTA", formulario, botón invitado, botones sociales inertes.
- Pantalla Salón de la Fama en `/salon`: tabs por juego, podio top 3, tabla top 12.
- Página 404 temática en `app/not-found.tsx` para rutas y juegos inexistentes.
- Reemplazar el template de Create Next App en `app/page.tsx`.

**Fuera de alcance (specs futuras):**

- Implementación de cualquier juego.
- Simulación de partida: timer de puntuación, pausa, botón FIN y modal "FIN DEL JUEGO".
- Autenticación real, sesión de usuario y nombre de usuario en el navbar.
- Fila "TU MEJOR MARCA" del salón de la fama (requiere sesión).
- Persistencia de cualquier tipo (localStorage, base de datos, cookies).
- Login social real (Google, GitHub).
- Contador de créditos funcional (se muestra fijo "CRÉDITOS · 03").
- Migración de estilos a utilidades Tailwind.

## Modelo de datos

Los datos son los mismos de `references/templates/data.jsx`, tipados.

```ts
// app/data/games.ts
export type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type CategoryFilter = "TODOS" | GameCategory;
export type GameColor = "cyan" | "magenta" | "yellow" | "green";

export type Game = {
  id: string;          // slug, usado en la URL: "bloque-buster"
  title: string;       // "BLOQUE BUSTER"
  short: string;       // descripción para la tarjeta
  long: string;        // descripción para el detalle
  cat: GameCategory;
  cover: string;       // clase CSS existente: "cover-bricks"
  color: GameColor;
  best: number;        // 28450
  plays: string;       // "12.4K"
};

export async function getGames(): Promise<Game[]>;
export async function getGame(id: string): Promise<Game | undefined>;
export async function getCategories(): Promise<CategoryFilter[]>;
```

```ts
// app/data/scores.ts
export type ScoreRow = {
  rank: number;   // 1-based
  name: string;   // "PX_KAI"
  score: number;
  date: string;   // "DD/MM/2026"
};

export type ScoreBoard = "detalle" | "salon";

export async function getScores(gameId: string, count: number, board: ScoreBoard): Promise<ScoreRow[]>;
```

Convenciones:

- Los 8 juegos, las 5 categorías y los 18 jugadores se copian literales del template.
- `getScores` reproduce `seededScores` del template: misma semilla da mismas filas.
- `board` elige la semilla. `"detalle"`: `id.length * 17 + 3`, 10 filas. `"salon"`: `id.length * 23 + 7`, 12 filas.
- Las funciones de datos usan `"use cache"`, porque `cacheComponents` está activo.
- Números se formatean con `toLocaleString("es-ES")`.

## Estructura de archivos

```
app/
  layout.tsx                  (modificado: Nav + main.av-main + Footer)
  page.tsx                    (reemplazado: Biblioteca)
  not-found.tsx               (nuevo)
  login/page.tsx              (nuevo)
  salon/page.tsx              (nuevo)
  juegos/[id]/page.tsx        (nuevo: Detalle)
  juegos/[id]/jugar/page.tsx  (nuevo: Reproductor)
  data/games.ts               (nuevo)
  data/scores.ts              (nuevo)
  _components/nav.tsx           (client: usePathname, menú móvil)
  _components/footer.tsx
  _components/game-card.tsx     (client: tilt con mouse)
  _components/library.tsx       (client: búsqueda + chips)
  _components/leaderboard.tsx
  _components/auth-form.tsx     (client: tabs + submit)
  _components/hall-of-fame.tsx  (client: tabs por juego)
```

## Plan de implementación

1. Crear `app/data/games.ts` y `app/data/scores.ts` con tipos, datos y funciones. Prueba: `pnpm build` compila.
2. Crear `_components/nav.tsx` y `_components/footer.tsx`. Integrarlos en `app/layout.tsx` con `<main className="av-main">`. Links con `next/link`; estado activo con `usePathname` (Biblioteca activa en `/` y en `/juegos/*`). Prueba: navbar y footer visibles en `/`.
3. Crear `_components/game-card.tsx` y `_components/library.tsx`. Reemplazar `app/page.tsx`: server component que llama `getGames()` y `getCategories()` y pasa datos a `Library`. Prueba: grilla con 8 juegos, búsqueda y chips filtran.
4. Crear `_components/leaderboard.tsx` y `app/juegos/[id]/page.tsx` con `generateStaticParams` desde `getGames()`. Llamar `notFound()` si `getGame` devuelve `undefined`. Prueba: `/juegos/caida` muestra detalle y 10 filas.
5. Crear `app/not-found.tsx` temático (título pixel "GAME OVER · 404", botón "VOLVER AL VAULT" a `/`). Prueba: `/juegos/no-existe` y `/xyz` muestran la 404.
6. Crear `app/juegos/[id]/jugar/page.tsx` con `generateStaticParams`. HUD fijo: Jugador "INVITADO", Puntuación 0, Vidas ♥ ♥ ♥, Nivel 01. CRT con "PRÓXIMAMENTE" y `crt-bottom` con el título del juego. Botón "SALIR" a `/juegos/[id]`. Prueba: navegar desde "JUGAR AHORA".
7. Crear `_components/auth-form.tsx` y `app/login/page.tsx`. Submit y "JUGAR COMO INVITADO" navegan a `/` sin guardar nada. Campo email solo en tab "CREAR CUENTA". Botones sociales sin acción. Prueba: tabs alternan, submit redirige.
8. Crear `_components/hall-of-fame.tsx` y `app/salon/page.tsx`. El server component precarga `getScores(id, 12, "salon")` de los 8 juegos y los pasa al client; tabs cambian sin request. Prueba: podio y tabla cambian al cambiar tab.

## Criterios de aceptación

- [ ] `pnpm build` termina sin errores.
- [ ] `pnpm lint` termina sin errores.
- [ ] La consola del navegador no muestra errores ni warnings de hidratación en las 5 rutas.
- [ ] `app/page.tsx` no contiene restos del template de Create Next App.
- [ ] `/` muestra 8 tarjetas de juego.
- [ ] Escribir "ser" en el buscador deja solo "SERPENTINA".
- [ ] Chip "SHOOTER" deja solo "INVASORES" y "ROCAS".
- [ ] Búsqueda sin coincidencias muestra "NO HAY RESULTADOS".
- [ ] Clic en una tarjeta o en "JUGAR" navega a `/juegos/[id]` del juego.
- [ ] `/juegos/caida` muestra título, descripción larga, 3 stats y 10 filas de leaderboard.
- [ ] Recargar `/juegos/caida` muestra las mismas 10 filas (semilla estable).
- [ ] "JUGAR AHORA" navega a `/juegos/[id]/jugar`.
- [ ] El reproductor muestra HUD fijo, "PRÓXIMAMENTE" y no tiene botones PAUSA ni FIN.
- [ ] "SALIR" en el reproductor vuelve a `/juegos/[id]`.
- [ ] `/juegos/no-existe` muestra la 404 temática.
- [ ] `/login` alterna tabs; el campo "Correo electrónico" aparece solo en "CREAR CUENTA".
- [ ] Enviar el formulario de `/login` navega a `/` y el navbar sigue mostrando "Iniciar Sesión".
- [ ] `/salon` muestra podio top 3 y 12 filas; cambiar de tab cambia los nombres.
- [ ] El link del navbar de la ruta actual tiene clase `active`.
- [ ] Con ancho < 840px aparece el botón hamburguesa y abre el panel lateral.
- [ ] Ningún componente usa `localStorage`, cookies ni `window` globals.

## Decisiones

- **Sí:** rutas reales de App Router (`/`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/login`, `/salon`). URLs compartibles y navegación nativa.
- **No:** SPA con hash-routing del template. Va contra el modelo de Next.
- **Sí:** datos ficticios en `app/data/` detrás de funciones async. Cambiar a base de datos solo toca `app/data/`.
- **No:** exportar arrays directos. Obligaría a tocar cada pantalla al migrar a base de datos.
- **No:** localStorage para usuario y puntuaciones. Persistencia y auth quedan para otra spec.
- **Sí:** login solo visual. El navbar muestra siempre "Iniciar Sesión".
- **Sí:** reproductor como placeholder estático sin modal de fin de juego.
- **No:** simulación de puntuación del template. No aporta sin un juego real.
- **Sí:** reusar las clases de `app/globals.css` ya portadas. Fidelidad máxima al diseño; Tailwind solo para ajustes puntuales.
- **No:** reescribir estilos en Tailwind. Riesgo de divergir del diseño.
- **Sí:** `notFound()` con `app/not-found.tsx` temático.
- **Sí:** `generateStaticParams` en rutas `[id]`. Prerenderiza las 8 páginas de cada ruta en build.
- **Sí:** `export const instant = false` en `/juegos/[id]` y `/juegos/[id]/jugar`. Leer `params` fuera de `<Suspense>` impide reusar el App Shell entre links aunque haya `generateStaticParams`; bloquear la navegación mantiene `notFound()` con status 404 real.
- **No:** `<Suspense>` con esqueletos alrededor de `params`. Navegación instantánea, pero exige diseñar esqueletos y `notFound()` en streaming devuelve status 200. Revisar al migrar a base de datos.
- **Sí:** componentes en `app/_components/`. El prefijo `_` los excluye del routing.
- **Sí:** filtros de biblioteca y tabs del salón como estado de cliente, igual que el template.
- **No:** filtros en query string. No pedido; se puede sumar después.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents` exige Suspense al leer `params` o datos no cacheados | `generateStaticParams` en rutas `[id]`, `"use cache"` en `app/data/` y `instant = false` en rutas `[id]` (ver `node_modules/next/dist/docs/messages/instant-shell-url-data.md`). |
| `usePathname` en el navbar del layout raíz requiere Suspense en rutas dinámicas | Las rutas dinámicas tienen `generateStaticParams`. Si el build falla, envolver `Nav` en `<Suspense>`. |
| Diferencias de hidratación por `toLocaleString` entre servidor y cliente | Locale explícito `"es-ES"` en todo formateo. |
| Nombres de clases del template no portados a `globals.css` | Verificar cada clase usada contra `app/globals.css` antes de cada paso. |

## Qué **no** entra en esta spec

- Ningún juego jugable.
- Simulación de partida, pausa y modal de fin de juego.
- Autenticación real y sesión.
- Persistencia de puntuaciones.
- Login social.
- Contador de créditos funcional.

Cada uno, si llega, va en su propia spec.
