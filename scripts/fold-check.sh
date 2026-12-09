#!/bin/bash
set -euo pipefail

# Android foldable case (paycheck-planner-298): the Maestro flows in .maestro/fold/, with the fold between them.
# Maestro cannot fold a device, so this script does (`adb emu fold` / `unfold`) and checks what a flow cannot measure:
#   1-unfolded        a clean install, the sample budget, Settings, then the expense form with text typed
#                     check: the expense form is split at the hinge (Payee left of it, Add expense right of it)
#                     check: no control crosses the hinge
#   (fold)
#   2-folded          the typed payee and amount survived and save; Settings, Request a feature with text typed
#                     check: the keyboard is up and Send is above it
#   (unfold)
#                     check: the keyboard is still up and Send is above the unfolded keyboard (#316)
#                     check: the sheet's Send button is whole and in the first column, clear of the hinge (#315)
#   3-unfolded-again  the sheet is still open with its text and Send enabled; close it, back on Settings
#                     check: the app process is the one part 1 started (a fold never restarts the Activity)
#                     check: Settings is split at the hinge (Pro row left of it, Back up data right of it)
#                     check: no control crosses the hinge
#
# "Crosses the hinge" means a clickable view narrower than 40% of the screen with the hinge line inside it, above the
# bottom 15% (the system's bottom navigation, whose middle tab sits on the hinge, accepted in HAU-669).
#
#   ./scripts/fold-check.sh      (or SERIAL=emulator-5600; METRO_URL=http://127.0.0.1:8081 for a dev build)
#
# Needs the `fold` AVD (Pixel 9 Pro Fold) booted with a Release APK installed (a dev build's clean launch opens the
# dev launcher, not Metro). Screenshots go to catalog/fold/ (not committed).

cd "$(dirname "$0")/.."
APP_ID=com.johnhaup.paycheckplanner
serial="${SERIAL:-}"
if [[ -z "$serial" ]]; then
  for s in $(adb devices | awk '/^emulator-.*device$/{print $1}'); do
    [[ "$(adb -s "$s" emu avd name 2>/dev/null | head -1 | tr -d '\r')" == fold ]] && { serial=$s; break; }
  done
fi
[[ -n "$serial" ]] || { echo "No booted fold AVD; start one (emulator -avd fold -no-window) or set SERIAL"; exit 1; }
a() { adb -s "$serial" "$@"; }
OUT=catalog/fold
mkdir -p "$OUT"
failed=()

posture() {
  a emu "$1" >/dev/null
  sleep 4
  local want=OPENED; [[ $1 == fold ]] && want=CLOSED
  a shell cmd device_state state | grep -q "Committed state.*'$want'" || { echo "  the device did not $1"; failed+=("$1"); }
}
flow() { maestro --device "$serial" test -e METRO_URL="${METRO_URL:-}" ".maestro/fold/$1.yaml" || failed+=("$1"); }
# The display the app is on: the inner one unfolded, the outer one folded.
shoot() {
  local ids=($(a shell dumpsys SurfaceFlinger --display-id | awk '{print $2}'))
  local size=$(a shell wm size | awk '/Physical/{print $3}' | tr -d '\r')
  local id=${ids[0]}
  [[ ${size%x*} -lt 1500 && ${#ids[@]} -gt 1 ]] && id=${ids[1]}
  a exec-out screencap -p -d "$id" > "$OUT/$1.png"
}
# One line per node: "<left> <top> <right> <bottom> <clickable> <text>|<content-desc>", in pixels.
nodes() {
  a shell uiautomator dump /sdcard/fold-check.xml >/dev/null
  a exec-out cat /sdcard/fold-check.xml | tr '>' '\n' | grep '<node ' |
    sed -E 's/.* text="([^"]*)".*content-desc="([^"]*)".* clickable="([^"]*)".*bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]".*/\4 \5 \6 \7 \3 \1|\2/'
}
# above_keyboard <where>: the keyboard is up and Send's bottom edge is above its top edge. A Maestro assertion
# cannot see this: the keyboard is another window, so a button under it still counts as visible.
above_keyboard() {
  local ime=$(a shell dumpsys window | grep -m1 -oE 'type=ime frame=\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\] visibleFrame=\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\] visible=true')
  local top=$(sed -E 's/.*visibleFrame=\[[0-9]+,([0-9]+)\].*/\1/' <<<"$ime")
  local send=($(nodes | grep -E ' Send\|' | head -1))
  if [[ -z "$ime" ]]; then echo "  $1: the keyboard is not up"; failed+=("keyboard $1")
  elif (( ${#send[@]} < 4 )); then echo "  $1: Send not found"; failed+=("send $1")
  elif (( send[3] > top )); then echo "  $1: Send ends at ${send[3]}, under the keyboard at $top"; failed+=("send $1")
  fi
}
# first_column <where> <pattern>: the first node matching the pattern ends left of the hinge and is whole. uiautomator
# clips bounds to the display, so a button pushed below the screen comes back thin or not at all.
first_column() {
  local node=($(nodes | grep -E -- "$2" | head -1)) middle=$(( $(width) / 2 ))
  if (( ${#node[@]} < 4 )); then echo "  $1: '$2' not found"; failed+=("column $1")
  elif (( node[2] > middle )); then echo "  $1: '$2' ends at ${node[2]}, past the hinge at $middle"; failed+=("column $1")
  elif (( node[3] - node[1] < 80 )); then echo "  $1: '$2' is ${node[1]}..${node[3]}, cut off"; failed+=("column $1")
  fi
}
pid() { a shell pidof "$APP_ID" | tr -d '\r'; }
width() { a shell wm size | awk '/Physical/{print $3}' | cut -dx -f1 | tr -d '\r'; }
hinge() {
  local size=$(a shell wm size | awk '/Physical/{print $3}' | tr -d '\r')
  local width=${size%x*} height=${size#*x}
  local hits=$(nodes | awk -v m=$(( width / 2 )) -v w="$width" -v tabs=$(( height * 85 / 100 )) \
    '$5 == "true" && $1 < m && $3 > m && ($3 - $1) < w * 0.4 && $2 < tabs {$1=$2=$3=$4=$5=""; print}' | sort -u | tr '\n' ' ')
  [[ -z "$hits" ]] || { echo "  on the hinge in $1: $hits"; failed+=("hinge $1"); }
}
# split <where> <pattern left of the hinge> <pattern right of the hinge>: the first node matching each
split() {
  local all=$(nodes) middle=$(( $(width) / 2 ))
  local left=($(grep -E -- "$2" <<<"$all" | head -1)) right=($(grep -E -- "$3" <<<"$all" | head -1))
  if (( ${#left[@]} >= 4 && ${#right[@]} >= 4 )); then
    (( left[2] <= middle && right[0] >= middle )) ||
      { echo "  $1 not split at the hinge (left ends ${left[2]}, right starts ${right[0]}, hinge $middle)"; failed+=("split $1"); }
  else
    echo "  $1: '$2' or '$3' not found"; failed+=("split $1")
  fi
}

a shell settings put system accelerometer_rotation 0
a shell settings put system user_rotation 0
# A `cmd device_state state <n>` override (from a manual walk) pins the posture and `adb emu fold` changes nothing
a shell cmd device_state state reset >/dev/null
posture unfold

flow 1-unfolded
started=$(pid)
shoot 1-unfolded-expense-form
split "the expense form" '\|e\.g\. Electric Company|Fold Water\|' 'Add expense\|'
hinge "the expense form"

posture fold
shoot 2-folded-expense-form
flow 2-folded
shoot 2-folded-request-sheet
above_keyboard "the folded sheet"

posture unfold
shoot 3-unfolded-request-sheet
above_keyboard "the unfolded sheet"
first_column "the Request a feature sheet" '\|Send$'
hinge "the Request a feature sheet"
flow 3-unfolded-again
shoot 3-unfolded-settings
[[ "$(pid)" == "$started" ]] || { echo "  the app restarted across the folds ($started -> $(pid))"; failed+=("restart"); }
split "Settings" 'Paycheck Planner Pro' 'Back up data'
hinge "Settings"

a shell settings put system accelerometer_rotation 1
if (( ${#failed[@]} )); then echo "fold check failed: ${failed[*]}"; exit 1; fi
echo "fold check passed (shots in $OUT/)"
