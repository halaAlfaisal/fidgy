#!/usr/bin/env bash
# Install Fidgy's Claude Code hooks into ~/.claude/settings.json.
# Idempotent: skips if already installed.
set -e

SETTINGS="$HOME/.claude/settings.json"
HOOKS_DIR="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$HOOKS_DIR/notify.sh"

chmod +x "$SCRIPT"

mkdir -p "$HOME/.claude"
[ -f "$SETTINGS" ] || echo '{}' > "$SETTINGS"

if grep -qE "fidgy/hooks/notify\.sh|sideQuests/hooks/notify\.sh" "$SETTINGS" 2>/dev/null; then
  echo "✓ Fidgy hooks already in $SETTINGS"
  exit 0
fi

if ! command -v jq >/dev/null 2>&1; then
  echo "⚠️  jq not found. Install with: brew install jq"
  echo "   Or add these manually to $SETTINGS:"
  cat <<EOF
"hooks": {
  "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "bash $SCRIPT thinking" }] }],
  "Notification":     [{ "hooks": [{ "type": "command", "command": "bash $SCRIPT input" }] }],
  "Stop":             [{ "hooks": [{ "type": "command", "command": "bash $SCRIPT done" }] }]
}
EOF
  exit 1
fi

cp "$SETTINGS" "$SETTINGS.bak.$(date +%s)"

CMD_THINKING="bash $SCRIPT thinking"
CMD_INPUT="bash $SCRIPT input"
CMD_DONE="bash $SCRIPT done"

jq \
  --arg ct "$CMD_THINKING" \
  --arg ci "$CMD_INPUT" \
  --arg cd "$CMD_DONE" \
  '
  .hooks //= {} |
  .hooks.UserPromptSubmit = ((.hooks.UserPromptSubmit // []) + [{ "hooks": [{ "type": "command", "command": $ct }] }]) |
  .hooks.Notification     = ((.hooks.Notification     // []) + [{ "hooks": [{ "type": "command", "command": $ci }] }]) |
  .hooks.Stop             = ((.hooks.Stop             // []) + [{ "hooks": [{ "type": "command", "command": $cd }] }])
  ' "$SETTINGS" > "$SETTINGS.tmp" && mv "$SETTINGS.tmp" "$SETTINGS"

echo "✓ Fidgy hooks installed in $SETTINGS"
echo "  UserPromptSubmit → $CMD_THINKING"
echo "  Notification     → $CMD_INPUT"
echo "  Stop             → $CMD_DONE"
echo
echo "Backup saved as $SETTINGS.bak.*"
