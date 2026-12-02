---
name: browser-tests
description: Frontend testing of an updated element or feature, carried out by the browser-agent (agent-browser CLI) against the running Vite dev server.
---

# Browser tests

Use this when a change affects a frontend element or feature in `frontend/src/`. The frontend has no automated test runner. The browser-agent runs the check: it drives a real Chromium session with the `agent-browser` CLI and reports what it observed.

Load the `agent-browser` skill before running any browser command. Always start Chromium yourself, do not let `agent-browser` launch it. Chromium must run with the Chrome DevTools Protocol (CDP) enabled so agent-browser can connect to it.

Never run agent-browser doctor.

## Before you start

Kill every Chromium process before starting the browser, so no stale browser holds a port, profile, or session. This closes every Chromium window on the machine, including any the developer has open. Run:

```bash
pkill -f '[c]hromium|[a]gent-browser'
pgrep -fl '[c]hromium|[a]gent-browser'   # must print nothing
```

If `pgrep` still lists processes, run `pkill -9 -f '[c]hromium|[a]gent-browser'` and check again. 

Do not start the setup until the check prints nothing. 

## Setup

1. Pick a backend port `3100`. 
2. Check it first: `ss -ltn | grep -q ':3100 ' && echo taken`. If it prints `taken`, choose another port.
2. Start the backend from the repository root with a temporary database, as described in [test-isolation](../test-isolation/SKILL.md). Do not use the developer's local database or live weather services. Use development mode, not Vite alone. The backend handles `/api` and serves the frontend through Vite middleware on one origin. :

```bash
DATABASE_PATH="$(mktemp -d)/weather.db" PORT=3100 NODE_ENV=development npx tsx backend/src/server.ts &
```

Confirm `curl -s -m 5 http://127.0.0.1:3100/health` prints `{"status":"healthy"}`.

3. Start Chromium yourself, with a dedicated profile and a fixed localhost debugging port. Chromium must expose CDP on port `9222`:

```bash
PROFILE=/tmp/weather-starter-browser-profile
rm -rf "$PROFILE"
chromium-browser --headless=new --no-sandbox --disable-gpu \
  --remote-debugging-port=9222 --user-data-dir="$PROFILE" about:blank &
```

4. Connect agent-browser to the manually started Chromium session, then open the app:

```bash
SESSION="$(agent-browser session id --scope worktree --prefix task)"
agent-browser --session "$SESSION" connect 9222
agent-browser --session "$SESSION" open http://127.0.0.1:3100
agent-browser --session "$SESSION" snapshot -i
```

5. Repeat Chromium setup if it crashes.

 
