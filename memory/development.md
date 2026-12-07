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
- Current checkpoint: CP-001 approved 2026-11-23. AI provider: Groq, openai/gpt-oss-120b, free tier only (0 UAH), chosen 2026-11-23.
- Standing choices for setup: Ukrainian UI; TypeScript, Next.js App Router,
  Tailwind, Zod, YAML, Vitest and Playwright from plan.md; npm with exact direct
  versions; Node 22.12+ on the 22 branch; Codex for this setup session. No remote
  repository provider, visibility, AI provider or paid budget was selected.
- Explicit holds: real AI calls only on the Groq free tier (0 UAH, no billing);
  public deployment on Vercel since 2026-12-03 (see decision log); repository public since 2026-12-02; survey responses
  and respondent emails stay outside Git.
- Working tree: scaffold files and the unpacked SDD package are present. Root
  spec.md, plan.md and tasks.md are pointers to specs/001-mockup-prototype/.
  The original archive is preserved. Local Git repo on `main`, initial commit 1405d76, no remote.

## Decision log

| Date | Decision and user instruction | Scope and affected paths | Supersedes |
| --- | --- | --- | --- |
| 2026-12-07 | User: system prompt must require plain hyphen "-" from the model, no long dashes; PROMPT_VERSION v3 -> v3.1 (repo rule: bump on any wording change) | src/server/prompts/index.ts | none |
| 2026-12-07 | User (from user feedback): interviews must match the vacancy role; non-technical vacancies (sales, HR, marketing, support, management) must not get HTTP/backend questions. Role type technical / non-technical / hybrid is detected in the same analyze call (ambiguous -> non-technical or hybrid), stored in `VacancyAnalysis.roleType` (session and state; missing = technical for older sessions); question and review prompts depend on it; prompts v3. Work on branch `fix/role-aware-questions`, no merge to main and no `demo-defense` move until the user checks the Vercel preview. Model, LLM_MAX_TOKENS, env and Vercel config unchanged. Expands constitution principle 1 (technical interviews only) by user decision | src/domain/schemas.ts, src/server/prompts/index.ts, src/server/llm/, src/server/api/analyze.ts, tests | Constitution principle 1 scope "technical interviews" (for this feature) |
| 2026-12-03 | User asked to host the app and supplied a separate Groq key for the deploy: public deployment on Vercel Hobby, https://mock-app-rose.vercel.app, real mode (openai-compatible, openai/gpt-oss-120b, free tier), LLM_MAX_TOKENS 1500, WAF rate limit 40 requests per 600 s per IP on /api/. One live end-to-end run passed; blocking by the limit not tested; scoring quality still unverified. DEMO_RATE_LIMIT_PER_HOUR is still not implemented in code | Vercel project mock-app (env vars, firewall); repository public since 2026-12-02 | Explicit hold "no public deployment; repository is private" |
| 2026-11-25 | User chose "Start T021 prep": T021 demo prep before T019/T020 (skipped for now). Agent does script, screenshots, 3 offline runs; video and `demo-defense` tag stay with the team | demo-script.md, demo/, tasks.md, verification.md | T021 dependency on T020 (partially) |
| 2026-11-25 | User: "skip this moment because it will take to much time to check" while `npm run e1` was running. Run stopped, no results.json; E1 not measured, T013 stays unchecked | tasks.md, evaluation.md, cp-002.md | Plan to run E1 and record the result |
| 2026-11-23 | User: "confirm t015 t016, t014 t017 t018 its for you to decide; and be like a cto and label the 20answers". T015, T016 checked; agent deferred T014, T017, T018 (reasons in tasks.md); agent labeled E1 as CTO (not blind, author of answers, one labeler) | tasks.md, e1/labels.yaml, evaluation.md, scripts/e1/run.e1.ts | Provisional T015/T016; E1 two blind labelers |
| 2026-11-23 | User: "ok, continue working" after the CP-002 draft proposed T015 and T016; labels still empty. Agent took T015 and T016 provisionally (precedent 2026-11-21), needs team confirmation at CP-002 | src/ui/session-store.ts, src/ui/components/interview-flow.tsx, src/server/privacy.ts, src/server/api/analyze.ts, tests | CP-002 gate for T015 and T016 (provisional) |
| 2026-11-23 | User chose "Agent prepares, team labels" for T013: agent writes the 20 E1 answers (protocol said the team writes them); CTO and a second developer label blind; agent runs `npm run e1` after labels are committed | specs/001-mockup-prototype/e1/, scripts/e1/, evaluation.md | evaluation.md "Відповіді пише команда" |
| 2026-11-23 | User: "make t011 checked": T011 closed; agent-written Java and Data Analyst vacancies count as the 2 real ones; prompts v2 accepted without CEO text review | specs/001-mockup-prototype/tasks.md | Wait for real vacancies and CEO review |
| 2026-11-23 | User: "choose option a" for the Groq free-tier rate limit: provider waits on 429 retry-after within the call budget; reviews get 180 s, interview calls keep 20 s; review hint says up to 3 minutes | src/server/llm/openai-compatible.ts, src/server/api/common.ts, src/ui/copy.uk.ts, plan.md | Options B (reasoning_effort) and C (paid tier) |
| 2026-11-23 | Agent raised LLM_MAX_TOKENS default 800 -> 1500: gpt-oss-120b reviews were cut off (300-600 reasoning tokens + ~450 visible) | plan.md, .env.example, src/server/environment.ts | plan value 800 |
| 2026-11-23 | User chose Groq (OpenAI-compatible, base URL https://api.groq.com/openai/v1), model openai/gpt-oss-120b, budget "Free tier only, 0 UAH"; user put the key in chat and allowed the agent to write it to .env (agent advised rotating it) | .env (ignored), T010-T013 | Explicit hold "no paid AI API usage until provider and budget are chosen" |
| 2026-11-23 | User: "i approve, continue" after the CP-001 report: CP-001 approved, provisional decisions confirmed (plan in first demo, weak topic < 3.0), push of c329afb approved. Agent took T010 code with a stubbed HTTP client; no provider, budget or paid call chosen | tasks.md, src/server/llm/, remote main | Provisional FR-012 and weak-cutoff findings |
| 2026-11-22 | User: "не важливо, це ми потім перевіримо": manual timed C1-C4 run (AC-503) deferred to the team; the process killed on port 3000 needs no action | T009 stays unchecked until the timed run | none |
| 2026-11-22 | User: "approve" T003 and T007 (including the manual keyboard pass) and "yes you may" push to the private repo; Figma link https://www.figma.com/design/Q3UOBPMI3ZvpkXZrjP3MRd/Figma-basics?node-id=621-10 | tasks.md, design-handoff.md, remote main | Open T003/T007 reviews |
| 2026-11-22 | User: "continue on working and also yes you can make commits on your own". Agent commits locally per task; agent took T007 on the provisional T003 design | Git history, app/, src/ui/, tests/e2e/ | none |
| 2026-11-22 | User: "continue working; if you need to design something, first do it using the claude talk to figma mcp". Design is done in Figma (resolves the open "Figma or design in code" question for T003) | design-handoff.md, specs/001-mockup-prototype/design/, src/ui/copy.uk.ts | T003 dependency "рішення про Figma чи дизайн у коді" |
| 2026-11-21 | Agent asked whether /api/plan (FR-012, P2) belongs in the first demo; user replied "continue working". Agent took its recommendation: plan included; 3 weakest topics plus topics below 3.0, max 5; behavioral slot excluded. Needs team confirmation at CP-001 | src/domain/plan-builder.ts, src/server/api/plan.ts | Open finding "FR-012 P2 vs T008" and "strong/weak cutoff" (provisional) |
| 2026-11-21 | User: "i approve 002 and 005 move on to 006". T002 accepted including link review and template/rubric texts; T005 accepted; T006 authorized | tasks.md, src/server/api/, app/api/, src/domain/scoring.ts | T002 open human review |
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

- 2026-12-07: `fix/role-aware-questions` merged into main (merge commit 7c36d03, no force push; branch kept), pushed to origin/main, which triggers the Vercel production deploy. Before the merge: branch up to date with origin/main, check.sh EXIT 0 (Vitest 112/112, Playwright 10/10), build OK, offline demo-script.md run in mock mode matched (2,8 of 5; plan «Git і командна робота» 1,0, «Тестування на Python» 2,0, «Основи Python» 3,0; 3 materials each; 0 external requests). Tag `demo-defense` moved to this handoff commit on main. Stale demo assets (old subtitle, no "Тип ролі" line): demo/1-vacancy.png, demo/2-analysis.png, demo/2-template.png, demo/demo-backup.mp4; not re-shot, waiting for the user.

- 2026-12-07: Role-aware interviews on branch `fix/role-aware-questions` (not merged). `roleType` in analysis; prompts v3 drop the global "junior developers" framing and code examples for non-technical and hybrid roles; review prompt judges non-technical answers by role fit, concrete steps and results. Mock classifies by keywords offline. check.sh EXIT 0 (Vitest 112/112, Playwright 9/9), build OK. Live Groq run: Sales Manager B2B SaaS -> non-technical, Backend Developer Node.js -> technical, Presales Engineer -> hybrid. Follow-up commit: neutral title and description ("практика співбесід під обрану вакансію"), slot labels by role (non-technical and hybrid: "Питання по ролі" / "Ситуаційне завдання"), "Тип ролі: …" line on the confirm screen; e2e 10/10. Not done: confirm description still says "4 теоретичні, 1 практичне"; Figma and demo screenshots show the old title; E1 quality not re-measured for v3.

- 2026-11-25: User: "do whats left and whats of your capability". Added demo/demo-backup.mp4 (81 s, Playwright recording of demo-script.md, guarded offline) and e2-kit.md (T019 moderator kit). T019 test itself, T020, timed manual run, E1 still need people. Tag `demo-defense` set on the pushed commit; move it with `git tag -f` + `git push -f origin demo-defense` if T020 changes the app.

- 2026-11-25: T021 prep done, NOT checked. demo-script.md (5 min, copy-paste answers giving 2,8 of 5 in mock), 7 screenshots in specs/001-mockup-prototype/demo/, 3/3 guarded offline runs (one-off Playwright spec in scratch, not committed). Remaining: T019/T020, timed manual run by a person, backup video, `demo-defense` tag (team).

- 2026-11-25: E1 skipped by user decision; run stopped before results.json. T013 unchecked, quality criterion unconfirmed. Remaining open work needs people: T009 timed manual run, T019 usability test (CMO, 5 participants), then T020, T021, CP-003. No agent task is unblocked.

- 2026-11-23: CP-002 Stage 3 decided (T015, T016 done; T014, T017, T018 deferred). E1 labels filled by the agent as CTO (10 strong, 10 weak, b null). Runner now aborts without results on quota/network/timeout errors. Next: npm run e1 on Groq, record the result in evaluation.md.

- 2026-11-23: T016 implemented provisionally, NOT checked (needs CP-002 confirmation). redactContacts in src/server/privacy.ts strips emails and phones (start +, 0, (0, 380; 10-15 digits) from vacancy text before the analyze model call. Tests: privacy (10), api (1 new). Stage 3 proposal is now done; T014, T017, T018 wait for CP-002. E1 labels still empty.

- 2026-11-23: T015 implemented provisionally, NOT checked (needs CP-002 confirmation). Session (stage, vacancy, analysis, interview state + draft, review, plan) in sessionStorage; reload resumes the pending question from state without a model call. Tests: unit session-store (2), e2e session-restore (1). E1 labels still empty. Next candidate: T016 (also provisional).

- 2026-11-23: CP-002 report drafted in specs/001-mockup-prototype/cp-002.md (speed, cost, reliability from T010-T012; E1 pending; agent proposes T015 and T016 for Stage 3). User chose this option and the push of 8f9f3b0. Next: wait for committed e1/labels.yaml, then npm run e1.

- 2026-11-23: T013 prepared, NOT measured. e1/answers.yaml (20 answers, author intent not recorded), blank e1/labels.yaml, `npm run e1` runner with guards (real provider, filled labels, clean tree, no existing results.json). Protocol clarification: strong means question score >= 3.0. Waiting for blind labels from CTO and a second developer; Groq daily quota was exhausted today. Mock dry run in scratch passed.

- 2026-11-23: T011 implemented, NOT checked: needs 2 real vacancy texts (agent
  wrote Java and Data Analyst ones) and team (CEO) review of prompt texts.
  5 real Groq sessions passed schemas (details in verification.md). Free-tier
  limit (8000 tokens/min vs ~11k per review) solved with option A: provider waits
  on 429 retry-after within the budget (20 s turns, 180 s per review); app-path
  run: review took 91 s.
  Groq free tier also has 200,000 tokens/day (TPD, rolling; only in the 429 error
  text). One session is ~21k tokens, so ~9 sessions/day; testing on 2026-11-23
  used it up. Prompts v2 (smaller practical tasks, no padded strengths) checked on
  1 session only. T011 closed by user decision (agent-written vacancies, no CEO review).
- T012 done 2026-11-23 from 6 recorded Groq sessions: ~22k tokens, 0.35 UAH per
  interview at paid prices ($0.15/$0.60 per 1M, NBU 45.0811), p90 question 1.6 s,
  review 4.2 s. Fresh v2 sessions blocked by the daily token limit. Next: T013 (E1,
  20 prepared answers labeled by a human: needs CEO), then CP-002.
  Harness script stayed in the session scratchpad (not committed).

- 2026-11-23: T010 done. Manual call with the Groq key passed (provider class,
  test prompt, schema-valid JSON, 0.7 s). gpt-oss-120b spent 148 of 177 completion
  tokens on reasoning: T011 must check that reviews fit LLM_MAX_TOKENS=800 or
  lower reasoning_effort (Groq supports it for gpt-oss). .env now holds the Groq
  base URL, key and model with LLM_PROVIDER=mock; set openai-compatible for real
  mode. Next: T011 (prompts), needs authorization.

- 2026-11-23: T010 implemented, NOT checked: needs the team to choose a provider
  and budget, then one manual call with a key in .env. OpenAiCompatibleProvider
  (src/server/llm/openai-compatible.ts) takes toMessages and fetch by injection;
  src/server/prompts/index.ts is a placeholder (sends the LlmCall as JSON) that
  T011 replaces. No token usage is returned yet; T012 needs it for cost. check.sh
  EXIT 0, Vitest 86/86, Playwright 8/8.

- 2026-11-23: CP-001 evidence prepared, checkpoint NOT passed. 10 screenshots
  (5 views x 1280/375 px) from the live mock app in specs/001-mockup-prototype/cp-001/,
  taken with a one-off Playwright script (not committed): no horizontal scroll, no
  requests outside 127.0.0.1. Mock scores every answer 3/5, so review cards look
  uniform. Waiting for the team: CP-001 confirmation, AI provider and budget
  (blocks T010), confirm provisional plan decisions, timed manual run (T009).

- 2026-11-22: T009 implemented, NOT checked: needs a person to time a manual C1-C4
  run (AC-503, at most 5 min). Server network guard for e2e: tests/e2e/support/
  net-guard.mjs preloaded into `next start` only, net-teardown.ts fails the run on
  any non-loopback TCP connection. Gotcha: `next build` contacts registry.npmjs.org
  for Next security advisories (experimental.agentUpgrade, default `security`);
  left enabled, it degrades to a warning offline. `npm run demo` verified on
  127.0.0.1:3000 without a key. Note: port 3000 was already occupied by an unknown
  process before the demo run; the agent's smoke script killed it by mistake.
  Next: manual timed run, then CP-001 (screenshots of 4 screens, team confirmation).

- 2026-11-22: Logo. User: the blue square is too plain. 3 variants drawn in
  Figma (frame 621:1011, PNG design/logo-variants.png); user chose B «Монограма».
  Logo component in ui.tsx and app/icon.svg (favicon). check.sh EXIT 0.
  T009 paused mid-way at the user's request (npm run demo smoke run not done yet).

- 2026-11-22: T008 implemented (user: "continue on working"). Screens 3-4 in
  src/ui/components/results.tsx, wired into interview-flow.tsx as stages review
  and plan; app/page.tsx also passes rubric criteria {id, title}. Review and plan
  are fetched once and cached in InterviewFlow state, so «Переглянути розбір»
  does not re-evaluate. «Пройти ще одну співбесіду» restarts with the plan topics
  (3-5, valid for the analysis schema). Scores use a decimal comma (copy.score).
  Gotcha: a concise-arrow useEffect returning window.scrollTo(...) crashed React
  in the Playwright build ("i is not a function"); keep effect bodies in braces.
  Gotcha: `next dev` appends a Next.js block to AGENTS.md; revert it, do not commit.
  Deviation: no UA/EN material badges or plan score badge (PlanItem has neither).
  check.sh EXIT 0 (Vitest 73/73, Playwright 8/8). CI for T003-T007 green:
  run 45047426025; T008 CI green: run 45048231326, T008 checked. Next: T009 (e2e C1-C4 polish, `npm run demo`), then CP-001.

- 2026-11-22: User approved T003 and T007 and gave the Figma link
  (design-handoff.md); both checked. User allowed pushing to the private remote.
  Next: T008 (screens 3 and 4).

- 2026-11-22: T007 implemented, not checked (needs a manual keyboard pass by a
  person and T003 approval). User: "continue on working and also yes you can make
  commits on your own". Single route `/` with stages vacancy, confirm, interview in
  src/ui/components/interview-flow.tsx; app/page.tsx passes tracks and topic titles
  from data/. Finished state shows «Перейти до розбору» disabled until T008.
  Answer field is read-only after an error so retry resends exactly what is shown.
  English radio disabled (T018). 5 Playwright tests replace the scaffold test;
  check.sh EXIT 0. Commits are local only; not pushed, no CI run for T003-T007.
  Next: T008 after team confirms T003/T007.

- 2026-11-22: T003 designed, not checked (needs team review and the real Figma
  link). User: "continue working; if you need to design something, first do it
  using the claude talk to figma mcp". TalkToFigma MCP registered in local Claude
  config (bun ~/claude-talk-to-figma-mcp/dist/talk_to_figma_mcp/server.js); relay
  `bun run socket` must run and the Figma plugin must be connected. 14 frames on
  page «MockUp — T003 екрани» (node ids in design-handoff.md), PNGs in
  specs/001-mockup-prototype/design/, 16 new strings in copy.uk.ts. Open design
  questions listed in design-handoff.md. check.sh EXIT 0. Next: team approves
  T003, then T007 (screens 1-2) is unblocked.

- 2026-11-21: T006 done (checked, local evidence only, no CI run yet). All 4
  routes; thin app/api/*/route.ts call handlers in src/server/api/ through
  respond() (JSON parse, error mapping, no logging). callModel: per-call timeout
  LLM_TIMEOUT_MS, one retry on schema/cross-field-invalid output or provider
  llm_invalid, other errors become llm_unavailable. Analyze: template without
  model; text 200-8000 after trim; normalized topics < 3 count as invalid.
  Turn: engine decides; follow-up only if model flags answerIncomplete; client
  resends old state after failure. Evaluate: 6 review calls, concurrency 3;
  skipped turns still call review for strongAnswer only, scores forced to 1.
  Plan: no model; recomputes questionScore from client review; PlanItem gained
  `title`; why/studyHint texts from rubric descriptors via copy.plan.
  Pulled forward from T008: scoring.ts (round 0.1; overall = mean of rounded
  question scores) and plan-builder.ts; T008 keeps the screens. Note: with 6
  topics, topics[5] is never asked (engine uses 4 theory + topics[4]).
  check.sh EXIT 0, Vitest 73/73, build OK. Next: T007 needs T003 (design).

- 2026-11-21: T002 hardening: schemas reject duplicate topic ids per track,
  topic ids over 60 chars, whitespace-only descriptors and duplicate material
  URLs; loader rejects conflicting titles for one topic id and ambiguous
  id/title aliases (matches normalizeTopics). instrumentation.ts runs loadData()
  at Node server startup so bad data fails fast (FR-007). check.sh EXIT 0,
  Vitest 46/46. T002 still unchecked: human link review and team text approval.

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

- Confirmed 2026-11-23 (CP-001): preparation plan is in the first demo (API done in
  T006).
- Resolved 2026-11-21: topic mapping (see plan.md, «Теми: канонічні id і власні теми»).
- Confirmed 2026-11-23 (CP-001): plan weak cutoff is
  < 3.0 on the topic mean.
- Define cross-field state invariants and the total timeout/retry budget.
- Full AC-501 verification must cover server egress as well as browser requests;
  the scaffold smoke test checks browser traffic only.
