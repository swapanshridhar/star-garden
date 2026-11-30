#!/bin/sh
# Keep the Star Garden home server running on a Mac: starts it when you log in and restarts it if it stops.
#
#   sh server/mac-autostart.sh install     start now and at every login
#   sh server/mac-autostart.sh uninstall   stop it and remove the login item
#
# Output goes to data/server.log. The Mac still has to be awake for the tablet to reach it.
set -eu

LABEL="com.star-garden.server"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

case "${1:-}" in
  install)
    PY="$(command -v python3)"
    mkdir -p "$ROOT/data" "$HOME/Library/LaunchAgents"
    (cd "$ROOT" && "$PY" build.py)
    cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>$PY</string><string>-u</string><string>$ROOT/server/server.py</string></array>
  <key>WorkingDirectory</key><string>$ROOT</string>
  <key>EnvironmentVariables</key><dict><key>STAR_GARDEN_QUIET</key><string>1</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$ROOT/data/server.log</string>
  <key>StandardErrorPath</key><string>$ROOT/data/server.log</string>
</dict>
</plist>
EOF
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    launchctl bootstrap "gui/$(id -u)" "$PLIST"
    sleep 1
    head -3 "$ROOT/data/server.log" 2>/dev/null || true
    echo "Installed. Star Garden now starts when you log in. Log: $ROOT/data/server.log"
    ;;
  uninstall)
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    rm -f "$PLIST"
    echo "Removed. Start it by hand with: python3 server/server.py"
    ;;
  *)
    echo "Usage: sh server/mac-autostart.sh install | uninstall" >&2
    exit 1
    ;;
esac
