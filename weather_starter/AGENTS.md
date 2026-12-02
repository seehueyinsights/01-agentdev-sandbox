# Weather Starter

Weather Starter is a TypeScript npm-workspaces monorepo for tracking Singapore locations and their latest weather snapshots.

## Universal

- Complete QA checks before reporting the change as complete.
- When a change affects behavior, setup, or repository workflows, update the relevant documentation in `src/content/docs/`.

## Progressive Disclosure

Read only the task-specific documentation needed for the work:

- [Tech stack and development](src/content/docs/techstack.md)
- [System architecture](src/content/docs/architecture.md)
- [Data schema and API](src/content/docs/data-schema.md)
- [Repository structure](src/content/docs/repository-structure.md)
- [Version control](src/content/docs/version-control.md)
- [Python conventions](src/content/docs/python.md)
- [TypeScript conventions](src/content/docs/typescript.md)
- [UI and themes](src/content/docs/themes.md)


When changing `AGENTS.md` or the repository’s instruction/documentation structure, record the decision and rationale in [Review doc](src/content/docs/agents-review.md).

## Repository Skills

Before working on a matching task, read the referenced `SKILL.md` completely.

- [Singapore weather API - Working with data.gov.sg weather endpoints or readings](skills/sg-weather-api/SKILL.md)
- [MCPorter - Browser debugging](skills/chrome-devtools/SKILL.md)
- [QA - Running or defining repository checks](skills/qa/SKILL.md)


## Subagents

- [codereviewer]
