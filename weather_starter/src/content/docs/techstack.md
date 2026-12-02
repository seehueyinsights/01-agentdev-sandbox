---
title: Tech stack
---

## Development commands

Install dependencies with `npm install` from the repository root.

```bash
npm run dev                 # Start through Portless
npm run docs                # Start the Astro Starlight docs server
npm run build               # Build frontend and compile backend
npm run lint                # Lint the frontend, backend, and scripts with ESLint
npm run format              # Format the codebase with Prettier (writes changes)
npm run start               # Start the compiled production server
npm test                    # Run the backend suite once
npm run test:watch          # Run Vitest in watch mode
npm run doctor              # Check /health and /api/locations
npm run reset               # Remove local SQLite database and WAL files
npm run db:generate         # Generate a Drizzle migration
npm run db:migrate          # Apply pending migrations
```

Workspace commands include `npm run build -w frontend`, `npm run build -w backend`, `npm run dev -w frontend`, `npm run dev -w backend`, and `npm run preview -w frontend`.

The normal development URL is `http://weather-starter.localhost:1355`. `PORTLESS_PORT` and `PORTLESS_HTTPS` control that URL; `PORT` controls direct Express startup and defaults to `3000`.

Other environment variables:

- `DATABASE_PATH` overrides the SQLite file.
- `WEATHER_API_KEY` can increase data.gov.sg rate limits.
- `LOG_LEVEL` and `LOG_FILE_PATH` configure logging.
- `WEATHER_STARTER_URL` changes the target used by `npm run doctor`.

The frontend uses relative `/api` requests. The older Vite proxy variables in `frontend/.env.local.example` are not required by the root development flow.

## Docs site and Mermaid

The Starlight docs site lives in `src/` and is configured by `astro.config.mjs`. `npm run docs` starts it with `astro dev`.

Mermaid support comes from `astro-mermaid`. Register `mermaid()` before `starlight()` in the integrations list so its markdown transform runs first. Any ` ```mermaid ` fenced block in a docs page then renders as a diagram, and it follows the Starlight light/dark theme through `autoTheme`. The `mermaid` peer dependency is installed at the root. `@mermaid-js/layout-elk` is not installed; add it only if a diagram needs the `elk` layout.

## Browser automation

The `agent-browser` CLI drives Chromium for UI checks. Use Chromium only. Do not use Google Chrome, Chrome for Testing, or the Firefox engine. It needs a headless Chromium installed on the machine, and the setup must be in place before any `agent-browser` command runs.

- Install a system Chromium. On Debian or Ubuntu, run `sudo apt install chromium-browser`. On Fedora, run `sudo dnf install chromium`.
- Do not rely on `agent-browser install`. Chrome for Testing has no Linux ARM64 build, so the managed download fails on ARM64 hosts.
- On ARM64 hosts, the agent-browser daemon may not launch the system Chromium. Start it yourself and attach by CDP port:

```bash
chromium-browser --headless=new --no-sandbox --disable-gpu \
  --remote-debugging-port=9222 --user-data-dir=/tmp/wsb-profile about:blank &
agent-browser --cdp 9222 open http://weather-starter.localhost:1355
```

Use a dedicated `--user-data-dir`, and keep the port bound to localhost. Run `agent-browser doctor` to check the Chromium and daemon state when a command fails.

## Project MCP server

`.mcp.json` at the repository root registers a project-scoped `sqlite` MCP server (`npx mcp-sqlite backend/weather.db`) so Claude Code can query the local weather database. It is created with `claude mcp add sqlite --scope project -- npx mcp-sqlite backend/weather.db`. The path is relative to the repository root, and the server needs the file to exist. Start the backend once (its migrations create `backend/weather.db`) if the file is missing. Do not use `npm run reset` for this, since it deletes the database.
