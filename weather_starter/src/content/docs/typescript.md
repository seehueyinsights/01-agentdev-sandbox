---
title: TypeScript conventions
---

- Keep TypeScript strict in both workspaces.
- Preserve ESM imports with `.js` extensions in backend source files. The backend package is `"type": "module"` and compiles with `tsc`, so relative imports need the emitted extension.
- Put provider-specific types and classes in the module that owns them. `WeatherProviderError` and `SingaporeWeatherClient` live in `backend/src/weather.ts`. Route code depends on the `WeatherClient` interface so tests can pass a fake.
- Keep the public API shape in `snake_case` and the database columns in `camelCase`. Convert between them only in `db.ts`.
- Frontend types in `frontend/src/types.ts` mirror the public API. Update them when the response shape changes.
- The Starlight docs site uses the root `tsconfig.json`, which extends `astro/tsconfigs/strict`.
