#!/bin/bash
# See README.md. `source setup.sh fn` only defines m() and shot().
U=065280BA-DAB6-4461-B21D-5DE57CAA891B
APP=com.johnhaup.paycheckplanner
HERE="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
OUT=/tmp/runner-scratch-106104280/564
mkdir -p "$OUT"
# Maestro keeps takeScreenshot files under ~/.maestro/tests/<run>/<flow>/takeScreenshot: copied here
m() {
  (cd "$OUT" && maestro --udid $U test -e METRO_URL=http://127.0.0.1:8082 -e SIZE="${SIZE:-UICTContentSizeCategoryL}" "$HERE/$1" 2>&1 | tail -${2:-6})
  find ~/.maestro/tests -path "*/takeScreenshot/*.png" -newer "$HERE/.stamp" -exec cp {} "$HERE/" \; 2>/dev/null
  touch "$HERE/.stamp"
}
shot() { xcrun simctl io $U screenshot "$HERE/$1.png" >/dev/null 2>&1 && echo "$1.png"; }
db() { sqlite3 "$(xcrun simctl get_app_container $U $APP data)/Documents/SQLite/paycheck-planner.db" "$@"; }
if [ "$1" != "fn" ]; then
  m 00-pro.yaml
  xcrun simctl terminate $U $APP; sleep 2
  db < "$HERE/seed.sql"
  db "PRAGMA user_version; SELECT id, payee, amount, flex FROM expenses"
  m launch.yaml
fi
