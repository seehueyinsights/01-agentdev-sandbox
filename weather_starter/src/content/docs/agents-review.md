---
title: Agents review
---

## AGENTS.md validation decision

The unconditional build and test commands were removed from `AGENTS.md`. They caused executable checks to run for documentation-only work without a task-specific need. Validation is now scoped to executable changes, setup or workflow changes, or an explicit user request.

## Documentation location decision

The project docs moved from the root `docs/` folder into `src/content/docs/`. Starlight only builds pages from that folder, so the docs were not visible on the site. Keeping one location avoids two copies drifting apart. Each moved page gained a frontmatter `title`, and the duplicate H1 was removed because Starlight renders the title. Links between pages use site routes such as `/architecture/`, and AGENTS.md points at the new paths.

## Architecture doc decision

`src/content/docs/architecture.md` was added and linked from `AGENTS.md`. It holds the system diagrams (components, runtime modes, add and refresh sequences, provider fetch, frontend state) so that `data-schema.md` and `repository-structure.md` can stay focused on the data and the file layout. Agents that change how the parts interact should read it first.

## Instruction structure decision

The combined `skills/project-skills.md` reference was split into four independently discoverable `SKILL.md` files under `skills/`: required checks, test isolation, updating tests, and static checks. This aligns the repository guidance with standard skill formatting, which uses one skill directory and YAML frontmatter for each skill, while preserving the existing project instructions.

The `skills/qa/SKILL.md` router was added to make the four QA skills discoverable as one project-level capability while preserving progressive disclosure. It points agents to only the focused guidance relevant to the change and retains the conditional validation policy from `AGENTS.md`.

The `skills/qa/browser-tests/SKILL.md` subskill was added so frontend changes have a documented verification path. The frontend has no automated test runner, so the browser-agent runs the check: it drives Chromium through the `agent-browser` CLI against the Vite dev server, in a named session that does not share the default browser. The subskill is linked from the QA router.

The subskill now starts Chromium itself with a dedicated profile and a fixed localhost port (9222), waits for the endpoint to answer, and attaches with `--cdp` instead of letting the daemon launch the browser. It serves the app from the backend on a free port rather than from Vite alone, because Vite on its own returns `index.html` for `/api` requests. On ARM64 hosts the daemon hung during browser connection, while the same Chromium served DevTools when started by hand. This matches the setup already documented in `techstack.md`. The skill and that page now describe the same procedure.

The browser-test skill now documents the concrete CDP workflow: launch Chromium with `--remote-debugging-port=9222`, connect with `agent-browser ... connect 9222`, and then open the local app in the named session. This uses the installed CLI's supported `connect` command and makes the manual browser-to-agent connection explicit.

The redundant `skills/qa/required-checks/` skill was removed. Its conditional verification policy duplicated `AGENTS.md` and the QA router, while its lint, test, build, and formatting commands were already documented by the QA router, static-checks guidance, repository docs, and the pre-commit hook. The QA router now owns the complete verification workflow, leaving focused subskills for static checks, test isolation, test updates, and browser checks.
