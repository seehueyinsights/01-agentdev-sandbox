---
name: test-isolation
description: Isolate tests that interact with databases or weather-service integrations from local data and live services.
---

# Test isolation

Tests must not use the developer’s local database or live weather services.

- Route tests should set `DATABASE_PATH` to a temporary SQLite file.
- Route tests should inject a fake `WeatherClient` instead of calling data.gov.sg.
- Weather-client tests should stub `fetch` responses.

The existing route tests use Supertest, a temporary SQLite database, and an injected fake weather client.
