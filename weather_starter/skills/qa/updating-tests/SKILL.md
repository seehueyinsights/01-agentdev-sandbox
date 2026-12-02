---
name: updating-tests
description: Update tests when changing weather parsing, provider payload handling, or route behavior.
---

# Updating tests

When changing weather parsing or provider payload handling, add or update representative provider payloads and assertions in `backend/src/weather.test.ts`. These tests cover payload parsing, nearest-area selection, optional metrics, provider failures, and 429 retry behavior.

When changing route behavior, update `backend/src/routes/locations.test.ts`. This suite covers HTTP API behavior without making live provider requests.
