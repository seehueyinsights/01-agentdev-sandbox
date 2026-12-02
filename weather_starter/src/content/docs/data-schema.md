---
title: Data schema and API
---

The database schema is defined in `backend/src/schema.ts`; generated SQL belongs in `backend/drizzle/`. The public API uses `snake_case` fields while the backend maps database camelCase columns to the public record shape.

Validate user-provided coordinates at the API boundary and preserve the Singapore bounds check.

Creating a location writes coordinates first, then attempts an immediate weather refresh. A provider failure leaves the location with the default `Not refreshed` snapshot and still returns HTTP 201. Manual refresh returns HTTP 502 for provider failures.

## Storage

SQLite holds one table, `locations`, created by the migration in `backend/drizzle/`. The database file defaults to `backend/weather.db` and can be moved with `DATABASE_PATH`. Migrations run when `backend/src/db.ts` loads, and the database uses WAL journal mode.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | integer | Primary key, autoincrement. Used in `/api/locations/:id` routes. |
| `latitude`, `longitude` | real | Required. A unique index covers the pair, so each coordinate can be saved once. |
| `created_at` | text | UTC timestamp, to the second, without a timezone suffix. |
| `condition` | text | Summary from the two-hour forecast. Default `Not refreshed`. |
| `observed_at` | text | Timestamp of the observation or forecast. |
| `source` | text | Provider source. Default `not-refreshed`. |
| `area` | text | Forecast area nearest the location. |
| `valid_period_text` | text | Forecast validity period as text. |
| `temperature_c`, `humidity_percent`, `rainfall_mm` | real | Nearest-station readings. Nullable. |
| `wind_speed_knots`, `wind_direction_degrees` | real | Nearest-station readings. Nullable. |
| `forecast_low_c`, `forecast_high_c` | real | From the 24-hour forecast. Nullable. |
| `uv_index` | real | Nullable. |
| `psi_twenty_four_hourly`, `pm25_one_hourly` | real | Air quality. Nullable. |
| `air_quality_region` | text | Region used for the air quality reading. Nullable. |
| `forecast_periods` | JSON text | Array of `{ label, forecast }`. Stored as JSON, defaults to `[]`. |
| `daily_forecast` | JSON text | Array of `{ date, forecast, temperature_low_c, temperature_high_c }`. Defaults to `[]`. |

The `WeatherSnapshot` interface in `backend/src/schema.ts` defines the shape of the weather columns. `weatherToColumns` and `rowToRecord` in `db.ts` convert between that shape and the database columns.

## API

All routes are under `/api`. Request and response bodies are JSON. Error responses use `{ "detail": "..." }`.

| Method | Path | Success | Errors |
| --- | --- | --- | --- |
| `GET` | `/api/areas` | 200 `{ areas: [{ name, latitude, longitude }] }`, sorted by name, cached in memory after the first load | 502 provider failure, 500 |
| `GET` | `/api/areas/nearest?latitude=&longitude=` | 200 `{ area: { name, latitude, longitude } }`, the area closest by great-circle distance. Equal distances resolve to the name that sorts first. | 422 non-numeric or outside Singapore, 502 provider failure while loading areas, 500 |
| `GET` | `/api/locations` | 200 `{ locations: [...] }`, newest first | 500 |
| `POST` | `/api/locations` | 201 with the location record | 409 duplicate, 422 invalid coordinates, 500 |
| `GET` | `/api/locations/:locationId` | 200 with the location record | 404, 500 |
| `DELETE` | `/api/locations/:locationId` | 204 | 404, 500 |
| `POST` | `/api/locations/:locationId/refresh` | 200 with the updated record | 404, 502 provider failure, 500 |
| `POST` | `/api/logs` | 204 | 422 when `event` is missing or malformed |

A location record has this shape:

```json
{
  "id": 1,
  "latitude": 1.3521,
  "longitude": 103.8198,
  "created_at": "2026-11-29T09:00:00",
  "weather": {
    "condition": "Partly Cloudy",
    "observed_at": "2026-11-29T09:00:00+08:00",
    "source": "data.gov.sg",
    "area": "Ang Mo Kio",
    "valid_period_text": "...",
    "temperature_c": 29.1,
    "humidity_percent": 74,
    "rainfall_mm": 0,
    "wind_speed_knots": 6,
    "wind_direction_degrees": 180,
    "forecast_low_c": 25,
    "forecast_high_c": 32,
    "uv_index": 7,
    "psi_twenty_four_hourly": 52,
    "pm25_one_hourly": 14,
    "air_quality_region": "central",
    "forecast_periods": [{ "label": "...", "forecast": "..." }],
    "daily_forecast": [{ "date": "2026-11-30", "forecast": "...", "temperature_low_c": 25, "temperature_high_c": 32 }]
  }
}
```

The example values are illustrative. Check `backend/src/weather.ts` for the actual mapping.

## Validation

- `latitude` and `longitude` must be numbers. Non-numeric input returns 422.
- Coordinates must be inside Singapore: latitude 1.1 to 1.5 and longitude 103.6 to 104.1. Anything outside returns 422.
- Duplicate coordinates return 409 with `Location already exists`.
- Path IDs are not validated beyond `Number(...)`. An ID that matches no row returns 404.
- The nearest-area endpoint applies the same bounds and numeric checks as location creation.

Keep the Singapore bounds check at the API boundary. The add-location form only marks the fields `required` and converts them with `Number(...)`, so the server must not depend on the browser to reject bad coordinates.

## Request logging

`pino-http` logs one line per request. The request serializer in `backend/src/server.ts` keeps only the path and drops the query string, because the nearest-area endpoint carries coordinates in its query. Raw coordinates must not reach `backend/logs/app.log` or stdout. Frontend events sent to `POST /api/logs` also carry no coordinates; `location_detect_outcome` sends only `{ outcome }`.

## Provider failures

- The two-hour forecast is required. If it fails, the whole snapshot fails.
- Every other metric is optional. A failed metric becomes `null` and a warning is logged.
- A `429` from data.gov.sg waits 10 seconds and retries, up to three attempts per request.
- Creating a location with a failed refresh still returns 201. The location keeps the `Not refreshed` default.
- A manual refresh with a failed provider returns 502 and leaves the stored snapshot as it was.

## Migration workflow

1. Update the Drizzle table definition and related TypeScript snapshot types.
2. Run `npm run db:generate`.
3. Review the generated migration.
4. Run `npm run db:migrate` locally and update read/write mapping in `backend/src/db.ts`.
5. Update API/frontend types and tests if the response shape changes.
