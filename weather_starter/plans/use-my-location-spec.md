# Spec: "Use my location" button

Status: `ready-for-agent` (not yet published to an issue tracker; see the Publishing note at the end)

## Problem Statement

Adding a location means searching a list of Singapore forecast areas. A user who is standing in Singapore and wants the forecast for where they are has to work out which area they are in first. They should be able to press one button and have their nearest forecast area added.

## Solution

A "Use my location" button in the add-location form. When pressed, the browser reports the user's position. The app asks the server for the nearest Singapore forecast area and adds it automatically, using the same stored coordinates the area picker uses. The user then sees which area was added. The feature works on `localhost` without HTTPS.

If the user is outside Singapore, nothing is added and the user is told why. If the nearest area is already tracked, the app treats that as success and shows the existing entry.

## User Stories

1. As a user in Singapore, I want to press "Use my location" in the add-location form, so that my nearest forecast area is added without searching for it.
2. As a user, I want the button to ask my browser for my position, so that I do not have to type or look up coordinates.
3. As a user, I want the nearest forecast area to be chosen from my position, so that the area I get matches where I am.
4. As a user, I want the added location to use the same area coordinates as the area picker, so that a location added by either method looks and behaves the same.
5. As a user, I want to be told which area was added, so that I know what the button did.
6. As a user, I want the new location to appear in my location list straight away, so that I can see its forecast without refreshing the page.
7. As a user outside Singapore, I want a clear message saying I appear to be outside Singapore, so that I understand why nothing was added.
8. As a user outside Singapore, I want nothing to be added, so that I do not end up with a forecast for an area I am not in.
9. As a user whose nearest area is already tracked, I want to be told that I already track it and see that entry, so that I am not shown a failure for something that already worked.
10. As a user who denies location permission, I want a message telling me permission was denied and how to re-enable it, so that I can fix it.
11. As a user whose browser cannot determine my position, I want a message saying my location is unavailable, so that I know it is not a bug in the app.
12. As a user whose position request takes too long, I want a timeout message, so that the button does not hang.
13. As a user, I want the button to be disabled while a request is in progress, so that I cannot trigger duplicate adds.
14. As a user, I want the button to show a busy state while the position is being found and the area is being added, so that I know something is happening.
15. As a user on `http://localhost`, I want the button to work without HTTPS, so that I can run the app locally.
16. As a user opening the app from another device on my network, I want the button to show a clear message if the browser does not provide a position, so that I know why it does not work.
17. As a user, I want the coarse position to be enough to pick an area, so that the request is quick and uses less battery.
18. As a user, I want a recent position to be reused when available, so that repeat presses are fast.
19. As a user, I want a failed add to leave the form in a usable state, so that I can try again or use the area picker.
20. As a user, I want the existing area picker and manual add to keep working unchanged, so that this feature does not break them.
21. As a developer, I want the nearest-area calculation to run on the server, so that the Singapore bounds check and area data stay in one place.
22. As a developer, I want the server to reject coordinates outside Singapore, so that the API stays correct even if the browser is bypassed.
23. As a developer, I want the server to reject non-numeric coordinates, so that bad input never reaches the calculation.
24. As a developer, I want the server to load the area list itself when it is not cached, so that the browser does not need the area list before the button works.
25. As a developer, I want a provider failure while loading areas to return a 502 with a message, so that the UI can show it.
26. As a developer, I want the nearest-area lookup to be deterministic when two areas are equally close, so that repeat presses return the same area.
27. As a developer, I want each button outcome logged through the existing log endpoint, so that I can see how the feature is used.
28. As a developer, I do not want raw coordinates written to logs, so that the log stays free of location data.
29. As a developer, I want the README and the architecture and data-schema docs to describe the new endpoint and the button, so that the docs match the behaviour.
30. As a reviewer, I want backend tests for the nearest-area logic and the bounds rules, so that the calculation is verified without a browser.
31. As a reviewer, I want frontend tests for the outcome and error messages, so that each user-facing state is verified.

## Implementation Decisions

- **Stored coordinates:** The new location stores the matched area's label coordinates, not the user's position. This is the same model as the area picker, so both paths produce identical rows. Two users in the same area produce the same row, and the existing duplicate rule (409) applies.
- **Nearest-area calculation on the server:** A new read endpoint takes a latitude and longitude and returns the nearest area from the cached area list. Distance is great-circle distance (haversine). The server loads the area list if it is not cached, using the same loader as the existing areas endpoint.
- **Bounds check at the API boundary:** The new endpoint applies the same Singapore bounds as location creation (latitude 1.1 to 1.5, longitude 103.6 to 104.1) and rejects anything outside. Non-numeric input is rejected.
- **Adding the location:** The frontend does not add a separate "location" record from the browser position. It calls the nearest-area endpoint and then uses the existing create-location path with the returned area's coordinates. Creation rules, including the duplicate check and the immediate weather refresh, are unchanged.
- **Duplicate handling:** A 409 from creation is mapped to success. The frontend then selects the existing entry matching those coordinates and shows "Already tracking {area}".
- **Browser position:** Uses the browser geolocation API with coarse accuracy (`enableHighAccuracy` off), a timeout of about 30 seconds, and a `maximumAge` so a recent fix can be reused.
- **Localhost only:** The feature is supported on `http://localhost` and `127.0.0.1`, which browsers treat as secure contexts. No HTTPS or tunnel is added. Other origins may show the "position unavailable" message.
- **Error mapping:** Geolocation error codes map to separate messages: permission denied, position unavailable, and timeout. Outside-Singapore and provider failures have their own messages.
- **Automatic add:** Pressing the button adds the area without a confirmation step. The result is shown to the user.
- **Logging:** The outcome is sent through the existing log endpoint as an event named for the detection outcome. Outcomes are `added`, `already_tracked`, `outside_singapore`, `denied`, `unavailable`, `timeout`, and `failed`. Raw coordinates are never logged.
- **Button placement:** In the existing add-location form, alongside the area picker. The existing picker and manual add are unchanged.
- **Documentation:** The API table in the data-schema doc gains the new endpoint. The architecture doc and the README feature list gain the button.

### Nearest-area endpoint contract (proposed)

```ts
// GET /api/areas/nearest?latitude=<number>&longitude=<number>
type NearestAreaResponse = { area: { name: string; latitude: number; longitude: number } };
// 422 non-numeric or outside Singapore bounds
// 502 provider failure while loading areas
```

Tie-breaking: when two areas are the same distance, the one whose name sorts first is returned.

## Testing Decisions

A good test checks external behaviour: what the endpoint returns for given inputs, and what the user sees. It does not check internal calls or the order of helper functions.

- **Backend, nearest-area logic:** Given coordinates and a fixed area list, the nearest area is returned. Equal distances resolve by name. Empty or missing coordinate entries are skipped, as the existing `listAreas` already does.
- **Backend, bounds:** Coordinates just inside and just outside the Singapore bounds, and non-numeric values, return the documented status codes.
- **Backend, endpoint:** Success returns the area. Provider failure returns 502. Prior art: the existing `/api/areas` route tests and the `listAreas` parsing and caching tests in `backend/src/weather.test.ts` and `backend/src/routes/locations.test.ts`.
- **Frontend, outcomes:** Each geolocation error code and each server outcome produces the expected message and leaves the button usable. Geolocation is replaced with a stub in tests. Prior art: the existing area picker and add-form tests.
- **Frontend, duplicate:** A 409 from creation shows "Already tracking" and selects the existing entry.
- **Manual QA:** On `http://localhost`, press the button in Singapore, outside Singapore (mocked position), with permission denied, and with the area already tracked. The `browser-tests` QA subskill covers the browser checks.

## Out of Scope

- HTTPS, tunnels, or LAN access to the button from other devices.
- Storing or displaying the user's raw coordinates or position history.
- Continuous or background location tracking.
- Changing the area picker, manual add, or the weather refresh behaviour.
- Reverse geocoding or displaying a street address.
- A confirmation step before adding.

## Further Notes

- Decisions in this spec were agreed in a design interview: stored coordinates are area label coordinates, the nearest calculation is server-side, the bounds check applies, the feature is localhost only, and the add is automatic.
- Seams: the highest seam is the new nearest-area endpoint, which the frontend button calls. Tests should go through the endpoint and the rendered form. No new internal seam is needed.
- Documentation updates required by `AGENTS.md`: `src/content/docs/data-schema.md`, `src/content/docs/architecture.md`, and `README.md`.

## Publishing note

No issue tracker is configured in this repository (no tracker entry in `AGENTS.md` or the docs), and the `gh` CLI is not installed. This spec was saved locally at `plans/use-my-location-spec.md` instead of being published. The `/setup-matt-pocock-skills` command, which the to-spec skill refers to for tracker setup, is not available in this environment.
