#!/bin/sh
# Every test: the home server, the Google Sheet script, and the app end to end in headless Chrome.
# Run it after any change, from anywhere:  sh tests/run.sh
# Needs Python 3.9+, Node 22+ and Google Chrome or Chromium (CHROME_BIN can point at it).
set -e
cd "$(dirname "$0")/.."
python3 build.py > /dev/null
echo "== home server (Python)"
python3 -W ignore -m unittest discover -s tests -p "test_*.py"
echo "== Google Sheet script and the app (Node, Chrome)"
# a test that hangs fails after 90 seconds instead of holding the run open
node --test --test-timeout=90000 tests/*.test.js
