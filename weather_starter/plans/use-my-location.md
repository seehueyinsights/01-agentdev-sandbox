# Plan: Use my location

> Source PRD: `plans/use-my-location-spec.md`

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**: `GET /api/areas/nearest?latitude=<number>&longitude=<number>` returns `{ area: { name, latitude, longitude } }`. Errors: 422 for non-numeric or out-of-bounds input, 502 for a provider failure while loading areas. Existing routes are unchanged.
- **Schema**: no database changes. A location stores the matched area's label coordinates, the same as the area picker, so the existing unique index and 409 duplicate rule apply.
- **Key models**: the existing `ForecastArea` and location record. The frontend adds one API call and one result type for the nearest-area response.
- **Third-party**: the browser geolocation API, with coarse accuracy, a timeout of about 30 seconds, and reuse of a recent fix. No new server-side provider.
- **Scope**: `http://localhost` and `127.0.0.1` only. No HTTPS, tunnel, or LAN support.
- **Logging**: outcomes go through the existing `POST /api/logs`. Raw coordinates are never logged, by the server's request logger or by frontend events.
- **Request logging**: `pino-http` in `backend/src/server.ts` logs `req.originalUrl`, which includes the query string. The request serializer must drop the query string so the nearest-area coordinates never reach `backend/logs/app.log` or stdout.
- **Error surface**: the sidebar renders store errors. A failed initial load is shown as an error, not as the "No locations yet" empty state. The add-location button's failures use the same surface.
- **Existing create events**: `location_create_submitted`, `location_created`, and `location_create_failed` no longer send `latitude` or `longitude`. `location_created` logs the location id. Done (item 3), confirmed by the user in plan mode.
- **Frontend test setup**: the repo has no frontend test runner (only backend Vitest tests). Phases 2 to 4 mention frontend tests with stubbed geolocation. Open decision: add a frontend test setup (jsdom plus Testing Library), or cover the button through backend tests and browser QA only.

## Status

- Item 3 (create events drop coordinates): done in `frontend/src/state/store.tsx`. Build, lint, Prettier, and backend tests pass.
- Phase 1 (nearest-area endpoint, query-string redaction): done. Backend tests (22) pass and the request log shows only the path.
- Phases 2 to 4 (button, outside-Singapore and already-tracked outcomes, error states): implemented in `AddLocationForm.tsx`, `Sidebar.tsx`, `store.tsx`, and `geolocation.ts`. Browser QA covered only the denied path. The Singapore, outside-Singapore, and already-tracked paths are unverified in the browser; the nearest endpoint's 422, 200, and 409 behaviour was checked with curl.
- Phase 5: done. `location_detect_outcome` is logged, and `data-schema.md`, `architecture.md`, and the README are updated.
- Open decision still unresolved: no frontend test runner was added, so the frontend tests in Phases 2 to 4 are not written.

---

## Phase 1: Nearest-area endpoint

**User stories**: 21, 22, 23, 24, 25, 26, 30

### What to build

A server endpoint that takes a position and returns the nearest Singapore forecast area. It applies the Singapore bounds check and loads the area list if it is not cached. It can be verified with a plain HTTP request, without the UI.

### Acceptance criteria

- [ ] A position inside Singapore returns the nearest area by great-circle distance.
- [ ] When two areas are the same distance, the area whose name sorts first is returned.
- [ ] Non-numeric or out-of-bounds input returns 422.
- [ ] A provider failure while loading areas returns 502.
- [ ] Backend tests cover the nearest-area logic, the bounds rules, and the endpoint responses.
- [ ] The request logger writes the path without the query string. A request to `/api/areas/nearest?latitude=...&longitude=...` logs no latitude or longitude, and a test asserts this.

---

## Phase 2: Happy path, button adds the area

**User stories**: 1, 2, 3, 4, 5, 6, 14, 15, 20

### What to build

A "Use my location" button in the add-location form. It gets the browser position, calls the nearest-area endpoint, and creates the location with the returned area's coordinates. The new location appears in the list and the result shows the area name. The area picker and manual add still work.

### Acceptance criteria

- [ ] Pressing the button on `http://localhost` in Singapore adds the nearest area.
- [ ] The new location appears in the list without a page reload.
- [ ] The result shows the area name.
- [ ] The button shows a busy state and is disabled while a request is running.
- [ ] The area picker and manual add behave as before.
- [ ] Frontend tests stub geolocation and cover the success path.

---

## Phase 3: Outside Singapore and already tracked

**User stories**: 7, 8, 9

### What to build

Two outcomes that add nothing new. Outside Singapore, the user sees a clear message and nothing is added. If the nearest area is already tracked (409 from creation), the app shows "Already tracking {area}" and selects the existing entry.

### Acceptance criteria

- [ ] A mocked position outside Singapore shows the outside-Singapore message and adds nothing.
- [ ] Pressing the button for an area already in the list shows "Already tracking" and selects that entry.
- [ ] Neither outcome is shown as an error.
- [ ] Tests cover both outcomes.

---

## Phase 4: Permission, unavailable, timeout, and failure states

**User stories**: 10, 11, 12, 13, 16, 18, 19

### What to build

Each geolocation error and each provider failure has its own message. The button stays usable after any failure. Position uses coarse accuracy, a 30-second timeout, and reuses a recent fix. On a LAN origin where the browser gives no position, the user sees a clear message.

The sidebar renders store errors. A failed initial location load shows an error message instead of "No locations yet. Add one above." The add-location button's failures appear on the same surface.

### Acceptance criteria

- [ ] A failed initial load shows an error in the sidebar and does not show the empty-state text.
- [ ] Store errors from create, refresh, and delete are visible to the user.
- [ ] Permission denied shows a message that explains how to re-enable it.
- [ ] Unavailable and timeout each show their own message.
- [ ] After any failure, the button can be pressed again.
- [ ] A provider failure shows a message and adds nothing.
- [ ] Tests cover each error code.

---

## Phase 5: Logging and documentation

**User stories**: 27, 28, 29

### What to build

Each button outcome is sent to the existing log endpoint as one event, `location_detect_outcome`, with metadata `{ outcome }` and no raw coordinates. The area name may be included, as the area picker's `area_selected` event already does. The API table in `data-schema.md`, `architecture.md`, and the README feature list are updated to match the behaviour. The create-event change is already done (see Status).

### Acceptance criteria

- [ ] Each outcome (`added`, `already_tracked`, `outside_singapore`, `denied`, `unavailable`, `timeout`, `failed`) is logged as `location_detect_outcome`.
- [ ] Logs contain no latitude or longitude, from the request logger or from frontend events.
- [ ] The create events no longer include coordinates. (Done.)
- [ ] The three docs describe the new endpoint and the button.
- [ ] QA checks from `AGENTS.md` pass.
