---
title: Repository structure
---

This page is the file map. For how the parts interact at runtime, see [System architecture](/architecture/). For the rules on which layer owns which change, see [Version control](/version-control/).

## Top level

| Path | Purpose |
| --- | --- |
| `backend/` | Express server, SQLite persistence, and weather provider client. An npm workspace. |
| `frontend/` | React app built with Vite. An npm workspace. |
| `src/`, `astro.config.mjs` | Starlight docs site. `npm run docs` runs it. |
| `src/content/docs/` | Project documentation. Every page here is a docs-site page. |
| `skills/` | Repository skills, each with a `SKILL.md`. |
| `.agents/` | Project agent profiles, such as `code-reviewer.md`. |
| `scripts/` | Node scripts behind `dev`, `start`, `doctor`, and `reset`. |
| `drizzle.config.ts` | Drizzle Kit configuration. |
| `eslint.config.mjs` | ESLint flat config behind `npm run lint`. Frontend gets React and Hooks rules; backend and scripts get Node globals. |
| `config/mcporter.json` | MCP server config for the chrome-devtools skill. |

## Backend

| Path | Owns |
| --- | --- |
| `backend/src/server.ts` | Express app: `/health`, `POST /api/logs`, the `/api` router, and frontend serving. |
| `backend/src/routes/locations.ts` | HTTP routes for locations. Validates coordinates and calls persistence and the provider. |
| `backend/src/db.ts` | SQLite connection, migrations, and location read/write helpers. Maps camelCase columns to the public shape. |
| `backend/src/schema.ts` | Drizzle table definition and the `WeatherSnapshot` type. |
| `backend/src/weather.ts` | data.gov.sg access, station and area selection, forecast and metric assembly, and 429 retries. |
| `backend/src/logger.ts` | Pino logging to the console and `backend/logs/`. Silent in tests. |
| `backend/drizzle/` | Generated SQL migrations. |
| `backend/src/**/*.test.ts` | Vitest suites. |

## Frontend

| Path | Owns |
| --- | --- |
| `frontend/src/App.tsx` | Composes `ThemeProvider`, `StoreProvider`, and `Layout`. |
| `frontend/src/api.ts` | Same-origin `/api` requests. |
| `frontend/src/state/store.tsx` | Locations, selection, loading and error state, and create, refresh, and delete actions. |
| `frontend/src/theme.tsx` | Theme list and the saved theme in local storage. |
| `frontend/src/types.ts` | Types that mirror the public API. |
| `frontend/src/components/` | Presentation components, formatters, and icons. |
| `frontend/src/index.css` | Theme styles and shared classes. |
