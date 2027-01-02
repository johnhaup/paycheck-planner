#!/bin/zsh
set -eu

# Acquire the runner simulator first. Use its assigned UDID, installed build,
# and Metro URL. Smoke clears app state and visits Welcome, both empty tabs,
# sample Paychecks, and first-open Settings with every tour step.
capture_dir=${0:A:h}
device=$1
metro_url=$2
label=$3
cd "$capture_dir"

xcrun simctl io "$device" recordVideo "$label.mov" &
recorder=$!
trap 'kill -INT "$recorder"; wait "$recorder" || true' EXIT
maestro --udid "$device" test -e "METRO_URL=$metro_url" ../../../.maestro/qa/smoke.yaml
