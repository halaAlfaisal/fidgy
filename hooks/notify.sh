#!/usr/bin/env bash
# Fidgy hook: POST a Claude lifecycle event to the running Fidgy app.
# Usage: notify.sh thinking | notify.sh done
event="${1:-thinking}"
curl -s -X POST http://127.0.0.1:7777/event \
  -H 'Content-Type: application/json' \
  -d "{\"event\":\"$event\"}" \
  >/dev/null 2>&1 || true
