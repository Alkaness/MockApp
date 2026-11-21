"""Print brief Codex session context; never infer task authorization."""

import json
import re
from pathlib import Path


def main() -> None:
    root = Path(__file__).resolve().parents[2]
    task_id = "unavailable; inspect current memory and tasks"
    project_name = "Project"
    try:
        config = json.loads((root / "tools/ai/context.json").read_text())
        project_name = str(config["project_name"])
        tasks = (root / config["tasks_path"]).resolve()
        tasks.relative_to(root)
        match = re.search(
            r"^- \[ \] \*\*(T[0-9]+[A-Za-z]?)\*\*",
            tasks.read_text(encoding="utf-8"),
            flags=re.MULTILINE,
        )
        task_id = match.group(1) if match else "none listed"
    except (OSError, ValueError, KeyError, TypeError):
        pass
    context = (
        f"{project_name}. Follow AGENTS.md and memory/development.md. "
        "Use the latest user-authorized scope; an unfinished task is not "
        "permission to start it. Check dependencies and agreed checkpoints. "
        f"First unfinished task in the selected feature: {task_id}."
    )
    print(
        json.dumps(
            {"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": context}}
        )
    )


if __name__ == "__main__":
    main()
