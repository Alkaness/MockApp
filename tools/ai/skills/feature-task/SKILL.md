---
name: feature-task
description: Implement or fix one approved task in this repository's SDD workflow, connecting acceptance criteria to code and observed verification. Use for implementation after feature scope and dependencies are defined; not for drafting specs, unrelated setup or publication.
---

# Implement one SDD task

Read AGENTS.md and the current scope in memory/development.md. Locate the
selected task's spec, plan and dependencies before editing. A next unfinished
task is a candidate, not permission. Respect explicit holds and checkpoints.

Map the task to its acceptance criteria and inspect the affected interfaces.
Read source-review notes or domain data only where needed. Keep source facts,
user clarifications and implementation assumptions distinct. Raise a material
conflict before changing the affected requirement.

Implement the smallest coherent change within the approved deliverable. Preserve
unrelated work and sensitive inputs. Use meaningful generated or authorized
examples to verify the changed behavior and relevant failure boundaries.
When modifying an artifact, check preservation requirements through real I/O
if those properties are part of acceptance.

Run targeted checks and the project's configured scripts/check.sh. Resolve
findings before final verification. Record actual commands, results and limits;
local passing checks do not prove external CI or hosted behavior.

Mark a task complete only after all its requirements are met. Update task
evidence and the current handoff in memory/development.md. Report the outcome
and wait at agreed checkpoints; continue within scope already authorized.
