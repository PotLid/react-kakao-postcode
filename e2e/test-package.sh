#!/usr/bin/env bash
# Run outside the checkout so self-references cannot hide missing published files.
set -euo pipefail
archive=${1:?Expected an absolute path to the npm tarball}
react=${2:?Expected a React version}
repo=$(cd "$(dirname "$0")/.." && pwd)
consumer=$(mktemp -d)
trap 'rm -r -- "$consumer"' EXIT

cd "$consumer"
echo '{"private":true}' > package.json
npm install --ignore-scripts --no-audit --no-fund "$archive" \
    "react@$react" "react-dom@$react" "@types/react@${react%%.*}"

cp "$repo/e2e/package.mjs" .
node package.mjs
cp "$repo/e2e/consumer.ts" consumer.mts
cp "$repo/e2e/consumer.ts" consumer.cts
"$repo/node_modules/.bin/tsc" --module nodenext --strict --noEmit --types react consumer.mts consumer.cts
