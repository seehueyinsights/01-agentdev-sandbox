---
title: Version control
---

- Keep changes in their owning layer: provider/network code in `weather.ts`, persistence in `db.ts`, HTTP orchestration in route modules, and frontend requests in `api.ts`/the store.
- Review generated migrations before committing them.
- Do not commit `backend/weather.db`, SQLite WAL/SHM files, logs, `dist/`, or local environment files.
- Run `npm run format` before committing code changes. It writes Prettier formatting to the codebase, so check `git diff` afterwards. Only claim a formatting pass after `npx prettier --check .` succeeds. The pre-commit hook runs `npm run lint` and `npm test`.
- Run only the checks relevant to the change; for documentation-only edits, do not run build or test commands unless the user requests verification.
- When a change affects behavior, setup, or repository workflows, update the relevant documentation in `src/content/docs/`.
