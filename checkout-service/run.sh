#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
if [[ -z "${NW_DATA_DIR:-}" ]]; then
  if [[ -d /workspaces ]]; then
    NW_DATA_DIR="/workspaces/.store-engine-private/$(basename "$PWD")"
  else
    NW_DATA_DIR="$HOME/.store-engine-private/$(basename "$PWD")"
  fi
fi
export NW_DATA_DIR
umask 077
mkdir -p "$NW_DATA_DIR"
# A single writer owns this folder, including during setup and maintenance.
exec flock -n -E 73 -F "$NW_DATA_DIR/writer.lock" node checkout-service/service.mjs "$@"
