"""Activate the maintained local skill and hook without replacing conflicts."""

import os
import shutil
from pathlib import Path


def main() -> None:
    root = Path(__file__).resolve().parents[2]
    source = root / "tools/ai/skills/feature-task"
    destination = root / ".agents/skills/feature-task"
    hook_source = root / "tools/ai/hooks.json"
    hook_destination = root / ".codex/hooks.json"
    if not source.is_dir() or not hook_source.is_file():
        raise SystemExit("Missing maintained skill or hook source.")
    if destination.exists() or destination.is_symlink():
        if not (destination.is_symlink() and destination.resolve() == source):
            raise SystemExit("Preserving existing skill; merge manually.")
    if hook_destination.exists() or hook_destination.is_symlink():
        if not (
            hook_destination.is_file() and hook_destination.read_bytes() == hook_source.read_bytes()
        ):
            raise SystemExit("Preserving existing hooks; merge manually.")
    # Inspect every destination before making changes.
    destination.parent.mkdir(parents=True, exist_ok=True)
    hook_destination.parent.mkdir(parents=True, exist_ok=True)
    if not destination.is_symlink():
        destination.symlink_to(os.path.relpath(source, destination.parent))
    if not hook_destination.exists():
        shutil.copy2(hook_source, hook_destination)
    print("Ready: project skill and SessionStart hook. Verify discovery in Codex.")


if __name__ == "__main__":
    main()
