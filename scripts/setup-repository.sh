#!/bin/sh
set -eu
cd "$(dirname "$0")/.."

project_root=$(pwd -P)
git_root=$(git rev-parse --show-toplevel 2>/dev/null || true)
if [ -z "$git_root" ]; then
  git init -b main
elif [ "$git_root" != "$project_root" ]; then
  printf '%s\n' 'This directory belongs to another Git repository. Initialize this project separately.' >&2
  exit 1
fi

git config --local core.hooksPath .githooks
chmod +x .githooks/pre-commit scripts/check.sh
python3 tools/ai/activate.py
printf '%s\n' 'Git hooks and agent tooling are ready. No remote or publication was configured.'
