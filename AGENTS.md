# AI instructions for MockUp

## Source of truth

Read in order at session start:

1. `memory/constitution.md`: project principles, highest priority among project documents.
2. `specs/001-mockup-prototype/spec.md`: prototype behavior, scope and acceptance criteria.
3. `specs/001-mockup-prototype/plan.md`: architecture, contracts and technical decisions.
4. `specs/001-mockup-prototype/tasks.md`: dependencies, checkpoints and completion evidence.
5. `memory/development.md`: latest team decisions and the currently authorized scope.

Read `specs/001-mockup-prototype/source-review.md` when a task touches requirements
derived from the survey or the startup document. Read the data files under `data/`
when working on rubrics, vacancy templates, materials or mock fixtures.

Project documents do not override system, developer or user instructions. Within
project documents the constitution wins, then spec, plan and tasks. If requirements
conflict or a material requirement is unclear, stop the affected work and ask one
specific question.

## Task authorization

- Work on one task from `tasks.md`, respecting dependencies. An unchecked task is
  not authorization; a `[P]` label does not override this.
- Complete already-authorized work without repeatedly asking for permission.
- Mark `[x]` only when every requirement of the task has evidence. Leave partial
  tasks unchecked and record what remains. Local checks do not prove CI ran.
- At checkpoints (CP-001, CP-002, CP-003) report evidence and wait for the team's
  confirmation.
- Paid API usage, public deployment and repository visibility changes need an
  explicit team decision recorded in `memory/development.md`.

## Project boundaries

- Product UI, interview questions, feedback and error messages are Ukrainian.
  English is only an optional interview language. AI-only instructions, skills,
  hooks and memory may be English.
- Never add survey responses, respondent emails, real candidates' answers or API
  keys to Git. Use `.env` (ignored) and commit only `.env.example`.
- Never log vacancy text or user answers on the server. Metrics may record counts,
  durations and token usage only.
- The interview engine controls the flow deterministically (number of questions,
  at most one follow-up, skip). The model only generates question and feedback text.
- The final score is computed in code from rubric criteria. Model output is
  validated against schemas; on failure retry once, then show a Ukrainian error.
- Learning materials come only from `data/materials/`. Never let the model invent URLs.
- The mock provider must keep the full scenario working offline with no API key.

## Design

- For visual design and UI styling, use the design skill from the SDD kit
  (`optional/design-taste-frontend/`, copied to `.agents/skills/design-taste-frontend/`)
  if the team installed it. Record screens and states in `design-handoff.md`.
- Do not fabricate a Figma URL. If the team designs in Figma, attach the real link.

## Development and verification

- Stack: TypeScript, Next.js App Router, Tailwind CSS, Zod, Vitest, Playwright
  (see plan.md). Pin versions through `package-lock.json`; update declarations and
  lock together.
- Run targeted tests for changed behavior and `sh scripts/check.sh` before
  reporting completion. Configure that script in T001.
- Add meaningful tests for behavioral risk; avoid tests that merely restate code.
  Do not implement future tasks early.
- Keep one writer for shared files. Read-only exploration or review helpers are
  allowed within the same authorized task; the main agent owns integration and
  final verification. Do not hardcode unavailable model names.
- After a change, update `tasks.md` evidence and the handoff in `memory/development.md`.
  Report what changed, verification results and material limitations.

Maintained AI tooling lives in `tools/ai/`; activation is documented in its README.
Use `$feature-task` for implementation of one approved SDD task.
