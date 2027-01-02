#!/bin/bash
# Run runner sim acquire first. Use its assigned UDID and Metro URL.
# For the tours, clear app data, open the app, tap Try with sample data,
# advance each card, then open Settings and advance each card. Repeat
# with Reduce Motion enabled and relaunch. Step through both recordings.
# For amounts, open a sample paycheck, then change pay or a bill's amount.
# Record Cancel, Save, scrim, short and full pulls, and Android Back.
# Capture the keyboard and footer in light and dark at large text sizes.
# In Settings, open the Erase all data question and cancel it.
# Enable the screen reader and check entry and return focus, then restore settings.
# After phone checks, use the runner-assigned wide device to rotate or unfold
# while the amount sheet is open. Capture the result, then release the device.
set -eu
cd "$(dirname "$0")"
case "$1" in
  shot) xcrun simctl io "$2" screenshot "$3.png" ;;
  record) xcrun simctl io "$2" recordVideo "$3.mp4" ;;
  *) exit 2 ;;
esac
