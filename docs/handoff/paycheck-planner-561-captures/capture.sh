#!/bin/zsh
# Captures for paycheck-planner-561 (Paychecks scroll + spotlight tour motion).
# Device: the runner's pool simulator from `runner sim acquire` (dev build on Metro, this worktree).
# Usage: capture.sh <udid> <scratch dir> <before|after> <scenario>
# "before" = branch without the src/ edits (git apply -R the patch, `runner devapp`), "after" = with them.
# State: sample budget (Welcome > Try with sample data), free tier, Dark (fresh install default).
# Scenarios (402x874 pt screen):
#   setup     fresh launch on Metro, load the sample budget, leave the first tour running
#   scroll    slow drag up, fast fling up, reverse mid-fling, fling back to top
#   month     tap the next month's bar, then tap this month's pill and drag during the glide (interrupt)
#   tour      scroll down, Settings > Show tips again: tour starts from a scrolled list; Next x4, Done
#   skip      same replay, Skip on step 2
# Each records <scratch>/<before|after>-<scenario>.mp4 with simctl; frames: frames.sh.
set -e
U=$1; OUT=$2; TAG=$3; S=$4
APP=com.johnhaup.paycheckplanner
rec() { xcrun simctl io $U recordVideo --codec h264 --force $OUT/$TAG-$S.mp4 & REC=$!; sleep 1.5; }
stop() { sleep ${1:-1}; kill -INT $REC; wait $REC 2>/dev/null || true; }
swipe() { axe swipe --start-x 200 --start-y $1 --end-x 200 --end-y $2 --duration $3 --delta ${4:-10} --udid $U >/dev/null; }
tap() { axe tap --label "$1" --udid $U >/dev/null; }
replay() { # Show tips again from a scrolled list (Maestro finds the row by text; the tour starts as Settings closes)
  cat > $OUT/replay.yaml <<Y
appId: $APP
---
- swipe: { start: "50%,70%", end: "50%,35%", duration: 300 }
- tapOn: "Settings"
# Show tips again also brings back Settings' own tour: skip it when it is up
- tapOn: { id: "tourSkip", optional: true }
- scrollUntilVisible: { element: "Show What's New after updates" }
- tapOn: "Show tips again.*"
Y
  maestro --udid $U test $OUT/replay.yaml >$OUT/replay.log 2>&1 || { stop 0; tail -5 $OUT/replay.log; exit 1; }
}
case $S in
setup)
  cat > $OUT/setup.yaml <<Y
appId: $APP
---
- launchApp:
    clearState: true
    arguments:
      "--initialUrl": \${METRO_URL}
      "-EXDevMenuShowsAtLaunch": "NO"
      "-EXDevMenuShowFloatingActionButton": "NO"
      "-EXDevMenuIsOnboardingFinished": "YES"
- extendedWaitUntil: { visible: "Try with sample data", timeout: 60000 }
Y
  maestro --udid $U test -e METRO_URL=http://127.0.0.1:8082 $OUT/setup.yaml
  rec; tap "Try with sample data"; stop 9 ;;
scroll)
  rec
  swipe 650 350 2.5 5; sleep 1.2       # slow drag up
  swipe 700 250 0.15 30; sleep 0.4     # fast fling up
  swipe 300 700 0.15 30; sleep 1.5     # reverse during the momentum
  swipe 300 800 0.15 30; stop 2 ;;     # fling to the top
month)
  rec
  axe tap -x 96 -y ${5:-420} --udid $U >/dev/null; sleep 1.5       # second month's bar/pill
  axe tap -x 38 -y ${6:-152} --udid $U >/dev/null; sleep 0.12      # first month's pill, then interrupt
  swipe 600 520 0.4 5; stop 2 ;;
tour)
  rec; replay; sleep 3
  for i in 1 2 3 4; do axe tap --id tourNext --udid $U >/dev/null; sleep 1.6; done
  axe tap --id tourNext --udid $U >/dev/null; stop 2 ;;
skip)
  rec; replay; sleep 3
  axe tap --id tourNext --udid $U >/dev/null; sleep 1.6
  axe tap --id tourSkip --udid $U >/dev/null; stop 2 ;;
esac
