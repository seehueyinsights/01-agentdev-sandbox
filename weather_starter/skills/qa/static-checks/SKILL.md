---
name: static-checks
description: Determine which compilation, linting, and formatting checks apply to the project.
---

# Static checks

TypeScript compilation through `npm run build` is the current static check. Linting uses ESLint with the flat config `eslint.config.mjs` at the repository root, and `npm run lint` runs it across the frontend, backend, and Node scripts. Formatting uses Prettier with the shared `.prettierrc.json` at the repository root: `npx prettier --check .` verifies formatting and `npm run format` applies it.

Use the [QA router](../SKILL.md) for the complete verification workflow and its conditional policy.
