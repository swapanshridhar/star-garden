#!/bin/sh
# Starts the home server in Docker. A fresh ./data folder is created by Docker as root, which the server's
# own user can't write to, so when started as root this hands /data to that user first and then runs the
# server as it (never as root).
set -e
if [ "$(id -u)" = 0 ]; then
  chown -R stargarden /data
  exec su -p stargarden -s /bin/sh -c 'exec python server/server.py'
fi
exec python server/server.py
