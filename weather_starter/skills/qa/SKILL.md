---
name: qa
description: Select quality checks and test-safety guidances that matches change.
---

# QA

Use this skill to choose project-specific verification guidance. For executable behavior, project setup, repository workflow changes, or an explicit verification request, run `npm run lint`, `npm test`, `npm run build`, and `npx prettier --check .`. Documentation-only changes do not require executable checks unless verification is explicitly requested. Read only the focused subskill that matches the change:

- Read [static-checks](static-checks/SKILL.md) to determine the compilation, linting, and formatting checks for the project.
- Read [test-isolation](test-isolation/SKILL.md) when tests touch databases or weather-service integrations.
- Read [updating-tests](updating-tests/SKILL.md) when changing weather parsing, provider payload handling, or route behavior.
- Read [browser-tests](browser-tests/SKILL.md) for frontend testing of an updated element or feature, carried out by the browser-agent.

Follow the conditional validation policy in `AGENTS.md`.
