---
title: System architecture
---

Weather Starter is a single Express server that serves a React single-page app and a `/api` router. The server stores tracked Singapore locations in SQLite and refreshes each location's weather snapshot from data.gov.sg on demand.

## Components

```mermaid
flowchart LR
    subgraph Browser
        UI[React app<br/>frontend/src]
        Store[StoreProvider<br/>state/store.tsx]
        ThemeCtx[ThemeProvider<br/>theme.tsx]
        UI --> Store
        UI --> ThemeCtx
    end

    subgraph Server[Express server<br/>backend/src/server.ts]
        Static[Static files or Vite middleware]
        Health[GET /health]
        Logs[POST /api/logs]
        Router[/api router<br/>routes/locations.ts/]
    end

    subgraph Data[Persistence]
        DB[(SQLite<br/>backend/weather.db)]
        DrizzleDB[db.ts<br/>Drizzle + node:sqlite]
    end

    Provider[data.gov.sg<br/>api-open.data.gov.sg<br/>api.data.gov.sg]
    Weather[weather.ts<br/>SingaporeWeatherClient]
    Pino[logger.ts<br/>Pino console and file]

    Store -- "fetch /api/*" --> Router
    UI -- "interaction events" --> Logs
    Browser -. "page load" .-> Static
    Router --> DrizzleDB
    Router -- "refresh snapshot" --> Weather
    Weather -- "HTTPS" --> Provider
    Weather -- "store snapshot" --> DrizzleDB
    DrizzleDB --> DB
    Logs --> Pino
    Router --> Pino
    Weather --> Pino
```

Each backend concern lives in one module. The [repository structure](/repository-structure/) page lists which file owns what.

## Runtime modes

```mermaid
flowchart TD
    Start([Start]) --> Mode{NODE_ENV}
    Mode -- "development<br/>npm run dev" --> DevServer[tsx watch backend/src/server.ts]
    DevServer --> ViteMW[Vite dev server<br/>middleware mode, appType spa]
    ViteMW --> Serve[Serves frontend src with HMR]

    Mode -- "production<br/>npm run start" --> ProdServer[node backend/dist/server.js]
    ProdServer --> Dist[Express static<br/>frontend/dist]
    Dist --> Fallback[Unmatched routes return index.html]

    Mode -- "test<br/>npm test" --> NoFrontend[Frontend not served<br/>request logging off]
```

`createApp` decides how to serve the frontend. In development it attaches Vite middleware, so the app and the API share one origin. In production it serves `frontend/dist` and falls back to `index.html` for SPA routes. Tests skip the frontend and request logging.

## Add a location

The create route saves coordinates first, then tries one weather refresh. A provider failure does not roll the location back.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as AddLocationForm
    participant Store as StoreProvider
    participant API as POST /api/locations
    participant DB as db.ts
    participant W as SingaporeWeatherClient
    participant P as data.gov.sg

    UI->>API: GET /api/areas (on form open)
    API->>W: listAreas
    W->>P: two-hour forecast (area_metadata)
    User->>UI: Pick an area from the search list
    User->>UI: Submit
    UI->>Store: create(area label coordinates)
    Store->>API: POST /api/locations
    API->>API: Check numbers and Singapore bounds
    alt Outside bounds or not numbers
        API-->>Store: 422 with detail
    else Valid coordinates
        API->>DB: createLocation
        alt Same coordinates already stored
            DB-->>API: DuplicateLocationError
            API-->>Store: 409 with detail
        else New location
            DB-->>API: Row with default "Not refreshed" snapshot
            API->>W: getCurrentWeather
            W->>P: two-hr forecast, then metrics one at a time
            P-->>W: Payloads
            alt Forecast request failed
                W-->>API: WeatherProviderError
                API-->>Store: 201 with unrefreshed location
            else Snapshot built
                W-->>API: WeatherSnapshot
                API->>DB: updateWeather
                API-->>Store: 201 with refreshed location
            end
        end
    end
    Store->>API: GET /api/locations
    Store->>UI: Select the new location and close form
```

## Use my location

The "Use my location" button in the add-location form adds the nearest forecast area without a search. The browser supplies the position, the server picks the area, and the existing create path stores it. The feature runs on `http://localhost` and `127.0.0.1`, which browsers treat as secure contexts. No HTTPS or tunnel is added.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as AddLocationForm
    participant Store as StoreProvider
    participant Geo as Browser geolocation
    participant Near as GET /api/areas/nearest
    participant API as POST /api/locations

    User->>UI: Press "Use my location"
    UI->>Store: detectNearest()
    Store->>Geo: getCurrentPosition (coarse, 30 s timeout, recent fix reused)
    alt Permission denied, unavailable, or timeout
        Geo-->>Store: PositionError
        Store-->>UI: Sidebar error with a message for that reason
    else Position found
        Store->>Near: latitude, longitude
        alt Outside Singapore (422)
            Near-->>Store: 422
            Store-->>UI: Notice "outside Singapore", nothing added
        else Inside Singapore
            Near-->>Store: nearest area
            Store->>API: area label coordinates
            alt Already tracked (409)
                API-->>Store: 409
                Store-->>UI: Notice "Already tracking", existing entry selected
            else New location
                API-->>Store: 201
                Store-->>UI: Notice "Added", new entry selected
            end
        end
    end
```

The button's outcomes are `added`, `already_tracking`, `outside_singapore`, `denied`, `unavailable`, `timeout`, and `failed`. Each is logged once as `location_detect_outcome` with `{ outcome }` and no coordinates.

## Refresh a location

Manual refresh uses the same provider path but reports provider failures as errors instead of keeping the old snapshot.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Hero as Hero
    participant Store as StoreProvider
    participant API as POST /api/locations/:id/refresh
    participant DB as db.ts
    participant W as SingaporeWeatherClient
    participant P as data.gov.sg

    User->>Hero: Click refresh
    Hero->>Store: refresh(id)
    Store->>API: POST /api/locations/:id/refresh
    API->>DB: getLocation
    alt Not found
        API-->>Store: 404
    else Found
        API->>W: getCurrentWeather(lat, lon)
        W->>P: Forecast and metric requests
        alt Forecast request failed or rate limited after retries
            W-->>API: WeatherProviderError
            API-->>Store: 502 with detail
        else Snapshot built
            W-->>API: WeatherSnapshot
            API->>DB: updateWeather
            API-->>Store: 200 with refreshed location
        end
    end
    Store->>API: GET /api/locations
    Store->>Hero: Re-render with new snapshot
```

## Weather provider fetch

`SingaporeWeatherClient.getCurrentWeather` makes its requests one after another. Parallel bursts trip the data.gov.sg rate limit.

```mermaid
flowchart TD
    Begin([getCurrentWeather]) --> Forecast[Two-hour forecast<br/>required]
    Forecast -- "fails" --> Abort[Throw WeatherProviderError]
    Forecast -- "ok" --> Metrics

    subgraph Metrics[Optional metrics, each run in turn]
        direction TB
        M1[Air temperature, humidity,<br/>rainfall, wind speed, wind direction]
        M2[UV index]
        M3[PSI and PM2.5]
        M4[24-hour forecast]
        M5[4-day forecast]
        M1 --> M2 --> M3 --> M4 --> M5
    end

    Metrics --> Merge[Merge into WeatherSnapshot]
    Merge --> Done([Return snapshot])

    Metrics -. "one fails" .-> Null[Field set to null<br/>warning logged]
    Null -.-> Metrics

    Rate{HTTP 429?} -. "on any request" .-> Wait[Wait 10 seconds<br/>up to 3 attempts]
```

Only the two-hour forecast is required. Any other metric that fails becomes `null` in the snapshot, and the request still succeeds. A 429 response triggers a 10-second wait and up to three attempts for that request.

## Frontend state

```mermaid
flowchart LR
    subgraph Providers
        TP[ThemeProvider<br/>localStorage weather-starter-theme]
        SP[StoreProvider]
    end

    SP --> State[(locations<br/>selectedId<br/>isAdding<br/>isLoading<br/>refreshingId<br/>deletingId<br/>error)]
    State --> Sidebar[Sidebar<br/>SidebarCard list<br/>AddLocationForm]
    State --> Hero[Hero<br/>Tiles, HourlyStrip,<br/>TenDayForecast, MapCard]
    TP --> Layout[Layout<br/>data-theme attribute]
    Layout --> Sidebar
    Layout --> Hero

    SP -- "load on mount<br/>and after each action" --> API[api.ts<br/>same-origin /api]
```

The store owns all weather state. The selected location is held by ID. If that location disappears, the store falls back to the first remaining location. Theme state is separate, so switching themes does not reload weather data.

## Sidebar cards

Each saved location has one card in the sidebar. A card has three lines:

1. The area name. If the snapshot has no area, the card shows the coordinates to three decimals.
2. `My Location · Home` on the first location in the list. Other cards leave this line empty, so the third line lines up across all cards.
3. The observation time, formatted in the browser's locale. A location that has never been refreshed shows `Not refreshed`.

The API lists locations by creation time, newest first. The Home card is therefore the most recently added location, and adding a new location moves the Home marker to it.

## Design rules

- The browser never calls data.gov.sg. All weather data comes from the backend snapshot.
- Weather requests run one at a time to stay under the provider rate limit.
- A location saved with a failed first refresh still exists. It shows the `Not refreshed` default until a manual refresh succeeds.
- The public API uses `snake_case` fields. The database uses `camelCase` columns, and `db.ts` maps between them.
