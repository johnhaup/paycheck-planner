#!/usr/bin/env bash
set -euo pipefail
# Boot runner headless at port 5580 without snapshots before running this script.
# Only flow YAML changed, so use the prebuilt Release APK.
device=emulator-5580
adb -s "$device" wait-for-device
until [[ $(adb -s "$device" shell getprop sys.boot_completed | tr -d '\r') == 1 ]]; do sleep 2; done
adb -s "$device" shell settings put system font_scale 1.0
adb -s "$device" shell settings put secure show_ime_with_hard_keyboard 1
for key in window_animation_scale transition_animation_scale animator_duration_scale; do
  adb -s "$device" shell settings put global "$key" 0
done
adb -s "$device" install -r "$HOME/runner/work/paycheck-planner/_dev-android/android/app/build/outputs/apk/release/app-release.apk"
flow=$1
scratch=$(mktemp .maestro/qa/.capture-570-XXXXXX.yaml)
trap 'rm -f "$scratch"' EXIT
# Stop immediately after the summary assertion. Relative subflows resolve from qa/.
awk '/assertVisible: .*assigned|assertVisible: .*zugewiesen/ {print; exit} {print}' ".maestro/qa/$flow.yaml" > "$scratch"
maestro --device "$device" test --debug-output .qa-570 "$scratch"
adb -s "$device" exec-out screencap -p > "docs/handoff/paycheck-planner-570-captures/$flow-expanded-summary.png"
