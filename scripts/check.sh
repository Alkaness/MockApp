#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export LLM_PROVIDER=mock
export LLM_API_KEY=
export NEXT_TELEMETRY_DISABLED=1

if [ ! -x node_modules/.bin/next ]; then
  printf '%s\n' 'Dependencies are missing. Run npm run setup first.' >&2
  exit 2
fi

npm run lint
npm run format:check
npm run typecheck
npm test
npm run test:e2e
