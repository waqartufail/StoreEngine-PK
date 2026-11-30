#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
port="${PORT:-8787}"
data="${NW_DATA_DIR:-/workspaces/.store-engine-private/$(basename "$PWD")}"
export NW_DATA_DIR="$data"
umask 077
if [ ! -s "$data/workspace.json" ]; then
  echo "No initialized Store Engine workspace in $data. Use your original Codespace and data directory."
  exit 1
fi
healthy() { curl -fsS --max-time 2 "http://127.0.0.1:$port/health" 2>/dev/null | grep -q '"status":"ok"'; }
if healthy; then exit 0; fi
nohup bash checkout-service/run.sh serve </dev/null >>"$data/service.log" 2>&1 &
for attempt in {1..15}; do
  sleep 1
  if healthy; then echo 'Checkout service is ready.'; exit 0; fi
done
echo "Checkout service did not become ready. Check $data/service.log." >&2
exit 1
