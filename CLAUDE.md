# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Arcade Vault: an online platform to play games and compete for the highest score. Currently a fresh Create Next App scaffold (`app/page.tsx` is still the template).

Development follows Spec Driven Design using the `/spec` and `/spec-impl` skills from `Klerith/fernando-skills` (install: `npx skills@latest add Klerith/fernando-skills`). Write or update the spec before implementing a feature.

## Commands

Package manager is pnpm (`packageManager: pnpm@11.21.0`).

- `pnpm dev` — dev server (Turbopack)
- `pnpm build` — production build (also runs type checking)
- `pnpm start` — serve the production build
- `pnpm lint` — ESLint (flat config, `eslint-config-next` core-web-vitals + typescript)

No test runner is configured yet.

## Stack and configuration

- Next.js 16.5 (App Router, `app/`), React 19.3, TypeScript strict, Tailwind CSS v4.
- This Next.js version differs from training data. Read the bundled docs in `node_modules/next/dist/docs/` (`app/`, `architecture/`, `index.md`, `llms.txt`) before writing Next.js code.
- `next.config.ts` enables `cacheComponents` and `partialPrefetching`, which change caching/rendering defaults; check the docs for both before adding data fetching or dynamic routes. `experimental.agentFeedback` is also on (see AGENTS.md).
- Tailwind v4 is wired through a Turbopack loader rule for `*.css` (`@tailwindcss/turbopack`), not PostCSS. Theme tokens live in `app/globals.css` via `@theme inline`.
- Layouts use the generated global type `LayoutProps<"/">` (from `next-env.d.ts` / `.next/types`), not hand-written props types.
- Import alias: `@/*` maps to the repo root.
- `pnpm-workspace.yaml` disables build scripts for `sharp` and `unrs-resolver`.
