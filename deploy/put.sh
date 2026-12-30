#!/bin/bash
# Publishes a built public copy: bash deploy/put.sh [dist-public] [--try]. With --try it only runs on this computer, on port 8787.
# Cloudflare sends only files it does not have yet, and changes over in one step. To go back: npx wrangler rollback, in deploy/.
set -eu; cd "$(dirname "$0")/.."; D=$(cd "${1:-dist-public}" && pwd); node tools/open-check.mjs "$D"; node deploy/stamp.mjs "$D"
BIG=$(find "$D" -type f -size +25600k | head -3); [ -z "$BIG" ] || { echo "Cloudflare takes files up to 25 MiB; too large: $BIG"; exit 1; }
cd deploy; if [ "${2:-}" = --try ]; then exec npx wrangler dev --assets "$D" --port 8787 --local --compatibility-date 2026-11-01; fi; npx wrangler deploy --assets "$D"
