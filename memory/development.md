# Current team decisions

Latest authoritative state first. Separate current scope from historical records.

- Project: MockUp, an AI trainer for technical job interviews. Active feature:
  `specs/001-mockup-prototype/`.
- Current authorized scope: T001 development setup. On 2026-11-21 the user asked
  to set up the project so it is ready to work with. This authorizes unpacking
  the SDD package, a local application scaffold, development tooling and checks.
  It does not approve all draft product requirements or later feature tasks.
- Current task: T001, locally verified on 2026-11-21 (deps installed, lockfile
  generated, local Git initialized, check.sh and build pass). Pushed to private
  Alkaness/MockApp; CI green for 77168fc (https://github.com/Alkaness/MockApp/actions/runs/44914191580). T001 complete.
- Standing user authorization: the user explicitly assigned all unfinished setup
  to the agent and authorized npm/network access commands. Do not ask again for
  permission to install dependencies, initialize local Git, or activate local
  agent tooling. The host must still permit these operations; user authorization
  does not change this session's enforced sandbox policy.
- Current checkpoint: CP-001 not reached.
- Standing choices for setup: Ukrainian UI; TypeScript, Next.js App Router,
  Tailwind, Zod, YAML, Vitest and Playwright from plan.md; npm with exact direct
  versions; Node 22.12+ on the 22 branch; Codex for this setup session. No remote
  repository provider, visibility, AI provider or paid budget was selected.
- Explicit holds: no paid AI API usage until provider and budget are chosen;
  no public deployment; repository is private (2026-11-21); survey responses
  and respondent emails stay outside Git.
- Working tree: scaffold files and the unpacked SDD package are present. Root
  spec.md, plan.md and tasks.md are pointers to specs/001-mockup-prototype/.
  The original archive is preserved. Local Git repo on `main`, initial commit 1405d76, no remote.

## Decision log

| Date | Decision and user instruction | Scope and affected paths | Supersedes |
| --- | --- | --- | --- |
| 2026-11-21 | User: "choose the best decision for it" (topic mapping). Chosen: catalog ids in state, model gets the catalog and returns ids; exact id/title match on server, otherwise custom topic without materials; no fuzzy matching | plan.md, src/server/topics.ts, mock provider | Open finding "map model topic strings to canonical IDs" |
| 2026-11-21 | User: "go on, yep write some templates for that"; agent did T002 data, leaving human link review open | data/, src/domain/schemas.ts, src/server/data-loader.ts | none |
| 2026-11-21 | User: "go on" after T004; agent took T005 (LlmProvider, MockProvider) | src/server/llm/, tests/unit/ | none |
| 2026-11-21 | User: "move on further" after T001; agent took T004 (InterviewEngine) as the next dependency-free code task | src/domain/, tests/unit/ | none |
| 2026-11-21 | User chose a private GitHub repository (Alkaness/MockApp) for T001 CI | Remote, CI | No repository visibility decision |
| 2026-11-21 | User assigned the unfinished setup to the agent and authorized npm/network access commands; complete setup autonomously when host permissions allow | T001 dependency installation, local Git/agent activation and checks | Any need to ask again for these setup actions |
| 2026-11-21 | User: "can you just setup all this stuff to be ready to work with"; perform local T001 setup using the proposed stack and offline defaults | app/, src/, tests/, scripts/, package/config files, .github/, tools/ai/, project documentation | No authorization to start T001 |
| 2026-11-09 | Team chose the topic MockUp: AI technical-interview trainer for juniors | Whole project | Earlier topic shortlist |
| 2026-11-18 | Problem, research results, target audience, solution and competitors written in the startup document | Source S002 in source-review.md | none |
| 2026-11-18 | User asked for an SDD plan for programming the prototype, based on the team's SDD kit | memory/, specs/001-mockup-prototype/, AGENTS.md | none |

## Last handoff

- 2026-11-21: T002 implemented, NOT checked: needs a human to open all 34 links
  (checklist in verification.md) and team approval of template/rubric texts.
  Tracks: python-backend, qa, frontend (5 topics each, 11 unique topic ids).
  loadData() validates schemas, weights sum to 1, file name = id, no materials for
  unknown topics. Topic mapping decided and implemented in src/server/topics.ts
  (normalizeTopics, resolveTopic). Next candidate: T006.

- 2026-11-21: T005 done. LlmProvider.generate(call) returns raw JSON; callers validate
  with llmOutSchemas (retry logic belongs to T006). MockProvider is deterministic:
  answers under 80 chars get answerIncomplete=true; review score by answer length.
  createProvider refuses openai-compatible with llm_unavailable until T010.
  Fixtures are in code, not data/mock/. Next: T006 needs T002 (data) first.

- 2026-11-21: T004 done. Pure engine in src/domain/interview-engine.ts (startInterview,
  nextStep, addQuestion, addFollowUp, applyAnswer, finishInterview, parseState with
  cross-field invariants; status is recomputed, never trusted). 16 Vitest tests;
  check.sh EXIT 0. Assumptions for team review: theory slots cycle topics,
  practical topic is topics[4 % n], behavioral topic is `behavioral`, added
  Turn.followUpSkipped. Next candidate: T005 (MockProvider), needs authorization.

- 2026-11-21 (Claude Code session): network available. npm run setup, setup:repo,
  format, sh scripts/check.sh (lint, format, typecheck, Vitest 6/6, Playwright 1/1)
  and npm run build all exit 0. package-lock.json generated. Initial commit 1405d76
  on main (pre-commit check.sh passed); mockup-sdd.zip is git-ignored. CI green on private remote: https://github.com/Alkaness/MockApp/actions/runs/44914191580. T001 marked [x].
  Next: T002 (data) and T004 (engine) are unblocked but not yet authorized;
  resolve the design findings below first.

### Earlier handoff (superseded where it conflicts)

- Prepared: Next.js/TypeScript/Tailwind starter page, Ukrainian copy, environment
  schema, exact direct dependency declarations, lint/format/typecheck/unit/e2e
  configuration, mock-only check script, GitHub Actions workflow, setup/demo
  commands, repository/agent activation command and README instructions.
- Local .env: created from .env.example in mock mode with no API key; ignored.
- Verification: see specs/001-mockup-prototype/verification.md. Installation was
  attempted and failed with EAI_AGAIN registry.npmjs.org. No package-lock.json or
  node_modules exists; application build, lint, format, typecheck, Vitest and
  Playwright have not passed. T001 remains unchecked.
- Remaining in T001: in a network-enabled regular terminal, run npm run setup,
  npm run setup:repo, npm run format and npm run check; commit the generated
  lockfile and obtain a real CI run once a GitHub remote is chosen.
- Next permitted action: finish T001 setup and verification. No later feature task
  was started. Resolve the review findings below before the affected feature work.
- Publication/CI: workflow prepared; no remote, commit, public deployment or
  external CI execution. No paid API requests.
- Latest retry: npm ping still fails with EAI_AGAIN. A request to run npm setup
  with expanded permissions was rejected by the execution service because the
  session has sandbox_approval=false. No tool to change the host policy is
  available in this session. The user's authorization remains valid.
- Latest requested build/test verification was attempted: npm run build exits 127
  (next: not found); npm test exits 127 (vitest: not found); npm run setup:repo
  exits 1 (.git/branches/: Read-only file system); scripts/check.sh exits 2
  (missing dependencies). These are failed command launches, not passing build
  or test results. The host must allow the installation and protected writes
  before T001 can be finished; no further chat authorization is needed.

## Design findings to resolve before feature implementation

- FR-012 and app/plan are P2, but T008/T009 require the preparation plan before
  CP-001; the overall P2 boundary says after CP-002. Decide the first demo scope.
- Resolved 2026-11-21: topic mapping (see plan.md, «Теми: канонічні id і власні теми»).
- Define the strong/weak cutoff for fractional weighted scores, such as 2.5.
- Define cross-field state invariants and the total timeout/retry budget.
- Full AC-501 verification must cover server egress as well as browser requests;
  the scaffold smoke test checks browser traffic only.
