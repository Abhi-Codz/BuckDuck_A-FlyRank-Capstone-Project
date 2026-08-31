#!/usr/bin/env bash
# Capture Lighthouse + axe + screenshot evidence for BuckDuck.
# Usage: ./audit/capture.sh http://localhost:4173
set -euo pipefail
URL="${1:-http://localhost:4173}"
HERE="$(cd "$(dirname "$0")" && pwd)"

echo "▶ Lighthouse → ${HERE}/lighthouse.json"
npx --yes lighthouse "$URL" \
  --quiet \
  --output=json --output=html \
  --output-path="${HERE}/lighthouse"

echo "▶ axe-core → ${HERE}/axe-results.json"
npx --yes @axe-core/cli "$URL" --save "${HERE}/axe-results.json"

echo "▶ Lighthouse summary:"
node -e "
const r = require('${HERE}/lighthouse.report.json');
for (const k of ['performance','accessibility','best-practices','seo']) {
  console.log('  ' + k.padEnd(16) + Math.round((r.categories[k]||{}).score*100));
}
"
