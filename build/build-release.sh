#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "1. Building compiled CSS..."
npm run build:css
npx prettier --write css/*.css >/dev/null

echo "2. Building LevelDB compendium packs..."
./build/build-packs.sh

echo "3. Building release/deltagreen.zip synchronized with release/system.json..."
rm -f release/deltagreen.zip

zip -q -r release/deltagreen.zip . \
  -x "release/*" \
  -x "test/*" \
  -x "packs/source/*" \
  -x "build/*" \
  -x "dist/*" \
  -x ".*" \
  -x "package.json" \
  -x "package-lock.json" \
  -x "node_modules/*" \
  -x "site/*"

TMP_STAGE="$(mktemp -d)"
trap 'rm -rf "$TMP_STAGE"' EXIT
cp release/system.json "$TMP_STAGE/system.json"
(cd "$TMP_STAGE" && zip -q "$ROOT_DIR/release/deltagreen.zip" system.json)

echo "Done: release/deltagreen.zip built for version $(node -p "require('./release/system.json').version")"
