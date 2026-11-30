#!/bin/sh
# Run Star Garden as a service on Debian or Ubuntu (a Proxmox LXC container, a Raspberry Pi, any Linux box).
#
#   sudo sh server/install-linux.sh             install or update in /opt/star-garden, start now and at boot
#   sudo sh server/install-linux.sh uninstall   stop and remove the service (the data folder is kept)
#
# Run it from the copied star-garden folder. If that folder has a data/ folder (from the Mac) and the server
# has no data yet, it is copied across, token included, so the tablet and phones keep working.
set -eu

DEST=/opt/star-garden
SRC="$(cd "$(dirname "$0")/.." && pwd)"
UNIT=/etc/systemd/system/star-garden.service

case "${1:-install}" in
  install)
    command -v python3 >/dev/null 2>&1 || { apt-get update && apt-get install -y python3; }
    id stargarden >/dev/null 2>&1 || useradd --system --home-dir "$DEST" --shell /usr/sbin/nologin stargarden
    mkdir -p "$DEST/data" "$DEST/apps-script"
    if [ "$SRC" != "$DEST" ]; then
      # the code is replaced on every install; the data folder is never touched
      for d in build.py src server; do rm -rf "${DEST:?}/$d"; cp -R "$SRC/$d" "$DEST/"; done
      if [ -f "$SRC/data/star-garden.db" ] && [ ! -f "$DEST/data/star-garden.db" ]; then
        cp "$SRC/data/star-garden.db" "$SRC/data/token.txt" "$DEST/data/"
        echo "Copied the existing data and token."
      fi
    fi
    (cd "$DEST" && python3 build.py)
    chown -R stargarden: "$DEST/data"
    cat > "$UNIT" <<EOF
[Unit]
Description=Star Garden home server
After=network-online.target
Wants=network-online.target

[Service]
User=stargarden
WorkingDirectory=$DEST
ExecStart=$(command -v python3) -u $DEST/server/server.py
Environment=STAR_GARDEN_QUIET=1
Restart=always
RestartSec=3
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
ReadWritePaths=$DEST/data

[Install]
WantedBy=multi-user.target
EOF
    systemctl daemon-reload
    systemctl enable star-garden >/dev/null 2>&1
    systemctl restart star-garden
    sleep 1
    journalctl -u star-garden -n 4 --no-pager -o cat || true
    echo "Installed. Status: systemctl status star-garden   Logs: journalctl -u star-garden -f"
    ;;
  uninstall)
    systemctl disable --now star-garden 2>/dev/null || true
    rm -f "$UNIT"
    systemctl daemon-reload
    echo "Removed the service. The data is still in $DEST/data."
    ;;
  *)
    echo "Usage: sudo sh server/install-linux.sh [install | uninstall]" >&2
    exit 1
    ;;
esac
