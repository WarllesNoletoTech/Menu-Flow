#!/usr/bin/env bash
# Run from a clean build on an isolated runner with a disposable local replica set.
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ "${NEXT_PUBLIC_API_URL:-}" != http://localhost:3001 ]]; then
  echo "O build precisa apontar para http://localhost:3001" >&2
  exit 1
fi
umask 077
export EVIDENCE_DIR="$(mktemp -d)"
export CHROMIUM_BIN="${CHROMIUM_BIN:-$(command -v google-chrome || command -v chromium)}"
test -x "$CHROMIUM_BIN"
export MONGODB_URI="mongodb://127.0.0.1:27017/evolution_lab_$(openssl rand -hex 10)?replicaSet=rs0"
export JWT_SECRET="$(openssl rand -hex 32)"
export FRONTEND_URL=http://localhost:3202 PORT=3001 BILLING_AUTOMATION_ENABLED=false ADMIN_SEED_ENABLED=false
node scripts/evolution/seed.cjs
NODE_ENV=production node Menu-Flow-backend/dist/main.js >"$EVIDENCE_DIR/api.log" 2>&1 &
backend=$!
node node_modules/next/dist/bin/next start Menu-Flow-frontend -H 127.0.0.1 -p 3202 >"$EVIDENCE_DIR/next.log" 2>&1 &
frontend=$!
trap 'kill "$backend" "$frontend" 2>/dev/null || true' EXIT
for attempt in {1..60}; do
  kill -0 "$backend" "$frontend"
  if curl --max-time 3 -fs http://localhost:3001/health >/dev/null &&
     curl --max-time 3 -fs http://localhost:3202/login >/dev/null; then break; fi
  sleep 1
done
kill -0 "$backend" "$frontend"
curl --max-time 3 -fs http://localhost:3001/health
echo "Capturas locais em $EVIDENCE_DIR. Não compartilhe mock.json nem os logs."
node scripts/evolution/traffic.cjs
node scripts/evolution/check.cjs 3202 SUPER_ADMIN,RESTAURANT_ADMIN,STOCK,CUSTOMER
node scripts/evolution/driver.cjs after
# Six load-test logins plus four browser logins exhaust the 10/minute budget.
sleep 61
node scripts/evolution/check.cjs 3202 KITCHEN,D00,BAR,CASHIER,ATTENDANT,WAITER,MANAGER
node scripts/evolution/redesign.cjs
