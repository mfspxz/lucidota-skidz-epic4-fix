#!/usr/bin/env bash
set -euo pipefail
source "$HATCH_HOOK_RUNTIME"
# Cheap local-file poll (fullsend-wave-done shape): wake only when the
# complaints queue gains status=new rows since last poll.
INBOX="$HOME/workspace/skidzontheblock/complaints/inbox.jsonl"
STATE="$HATCH_HOOK_STATE_DIR/last_new_count"
count=0
if [ -f "$INBOX" ]; then
  count=$(grep -c '"status": "new"' "$INBOX" || true)
fi
last=0
[ -f "$STATE" ] && last=$(cat "$STATE" || echo 0)
if [ "${HATCH_HOOK_DRY_RUN:-0}" != "1" ]; then
  mkdir -p "$HATCH_HOOK_STATE_DIR"
  echo "$count" > "$STATE"
fi
if [ "$count" -gt 0 ] && [ "$count" -ne "$last" ]; then
  wake "skidz complaints queue has $count new row(s)" "{\"new\":$count}"
else
  silent "no new complaints (new=$count last=$last)" "{\"new\":$count}"
fi
