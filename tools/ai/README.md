# Maintained agent tooling

`context.json` selects the feature used by the read-only `session_start.py`.
Keep it aligned with AGENTS.md and memory/development.md when changing features.

Run `python3 tools/ai/activate.py` from the new project to link `feature-task`
into `.agents/skills` and copy `hooks.json` into `.codex/hooks.json`.
The helper refuses conflicting destinations; merge unrelated hooks manually.
It does not edit Git configuration, project trust, user config or MCP settings.

Run `python3 tools/ai/session_start.py` to inspect JSON. Trust the repository
and hook through Codex, restart the session, and check `/hooks`. Protected
discovery/config paths may require an approved command or a regular terminal.
The short startup reminder is not a substitute for reading the project documents.

`config.example.toml` is optional. Merge useful entries into project config;
retain existing MCP/provider settings. Configure `scripts/check.sh`, then enable
Git checks with `git config core.hooksPath .githooks` and executable hooks.
Repeat the checks in your CI; a local Git hook alone is bypassable.

The project also provides `npm run setup:repo` to initialize a local repository,
configure its pre-commit hook, and run activation. It creates no remote and makes
no commits. Run it from a terminal with write access to `.git`, `.agents`, and
`.codex`; managed agent sessions may expose those directories as read-only.
