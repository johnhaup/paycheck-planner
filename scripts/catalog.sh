#!/bin/bash
set -euo pipefail

# Screen catalog: a screenshot of every screen, for looking at the design and for showing a
# treatment before and after. One Maestro flow per shot in .maestro/catalog/, a gallery page from
# the results. Runs a Debug build on the simulator against Metro, so a shot shows the working tree.
#
#   METRO_URL=http://127.0.0.1:8081 ./scripts/catalog.sh [--seed] [--out dir] [shot ...]
#
# --seed   Wipe the app and fill it again first (.maestro/catalog-seed.yaml).
#          Needed once per simulator; after that the shots reuse the data.
# --out    Where the shots go (default catalog/dark/, not committed). A treatment goes somewhere
#          else, so it can be put beside the catalog's shot of the same screen.
# shot     Names from .maestro/catalog/ without .yaml, or a prefix ("01-home", "3"). All by default.
#
# catalog/ is also the gallery: index.html (scripts/catalog.html) reads shots.json and the folder
# of shots beside it.

cd "$(dirname "$0")/.."

SIMULATOR="${CATALOG_SIMULATOR:-Paycheck Planner Dev}"
: "${METRO_URL:?Set METRO_URL to the running Metro, e.g. http://127.0.0.1:8081}"

SEED=false
OUT=""
SHOTS=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --seed) SEED=true ;;
    --out) OUT="$2"; shift ;;
    *) SHOTS+=("$1") ;;
  esac
  shift
done
OUT="${OUT:-catalog/dark}"

udid="$(xcrun simctl list devices available | sed -n "s/^ *$SIMULATOR (\([0-9A-F-]*\)).*/\1/p" | head -1)"
[[ -n "$udid" ]] || { echo "No simulator named \"$SIMULATOR\""; exit 1; }
xcrun simctl bootstatus "$udid" -b >/dev/null
xcrun simctl status_bar "$udid" override --time 9:41 --dataNetwork wifi --wifiMode active --wifiBars 3 \
  --cellularMode active --cellularBars 4 --batteryState charged --batteryLevel 100

FLOWS=()
if [[ ${#SHOTS[@]} -eq 0 ]]; then
  FLOWS=(.maestro/catalog/*.yaml)
else
  for shot in "${SHOTS[@]}"; do
    matches=(.maestro/catalog/"$shot"*.yaml)
    [[ -e "${matches[0]}" ]] || { echo "No shot matches \"$shot\""; exit 1; }
    FLOWS+=("${matches[@]}")
  done
fi

tmp="$(mktemp -d)"
mkdir -p "$OUT"
failed=()
run() {
  maestro --device "$udid" test -e "METRO_URL=$METRO_URL" "$1" --test-output-dir "$tmp" >"$tmp/log" 2>&1
}
if [[ "$SEED" == true ]]; then
  echo "seed"
  run .maestro/catalog-seed.yaml || { tail -20 "$tmp/log"; exit 1; }
fi
for flow in "${FLOWS[@]}"; do
  name="$(basename "$flow" .yaml)"
  if run "$flow"; then echo "ok    $name"; else echo "FAIL  $name"; failed+=("$name"); fi
done
find "$tmp" -path '*/takeScreenshot/*.png' -exec cp {} "$OUT/" \;
rm -rf "$tmp"
xcrun simctl status_bar "$udid" clear

cp scripts/catalog.html catalog/index.html
jq -n --arg app "Paycheck Planner" --arg device "$(xcrun simctl list devices -j | jq -r --arg udid "$udid" '.devices[][] | select(.udid == $udid) | .deviceTypeIdentifier | sub(".*SimDeviceType\\."; "") | gsub("-"; " ")')" \
  --arg ref "$(git rev-parse --abbrev-ref HEAD) @ $(git rev-parse --short HEAD)" --arg date "$(date +%F)" \
  --argjson dark "$(cd catalog/dark 2>/dev/null && ls *.png | sed 's/\.png$//' | jq -R . | jq -s . || echo '[]')" \
  '{app: $app, device: $device, ref: $ref, date: $date, sets: {dark: $dark}}' >catalog/shots.json

echo "Shots in $OUT, gallery in catalog/"
if [[ ${#failed[@]} -gt 0 ]]; then
  echo "Failed: ${failed[*]}"
  exit 1
fi
