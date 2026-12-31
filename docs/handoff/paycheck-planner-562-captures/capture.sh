#!/bin/bash
# Captures for #562 (Linux worker). Temporary: deleted before the PR.
# Device checks: AVD `runner` (sdk_gphone64_x86_64, Android 15 / API 35, 1080x2400 @420) on port 5580 with the runner's
#   Release APK (~/runner/work/paycheck-planner/_dev-android/android/app/build/outputs/apk/release/app-release.apk).
# Play media: Pixel_9_Pro AVD on 5661 (scripts/play-assets.mjs boots it) with the store demo APK made below.
set -euo pipefail
ROOT=$(git rev-parse --show-toplevel)
SDK=${ANDROID_HOME:-$HOME/Android/Sdk}
BT=$SDK/build-tools/36.0.0
BASE=$HOME/runner/work/paycheck-planner/_dev-android/android/app/build/outputs/apk/release/app-release.apk
OUT=${OUT:-/tmp/pp562/demo}
case "${1:-}" in
  demo-apk)
    # No gradle: this branch's JS bundled with EXPO_PUBLIC_STORE_DEMO=1, compiled by hermesc, swapped into a copy of
    # the runner's Release APK and signed with the Android debug key the Release build already uses.
    rm -rf "$OUT"; mkdir -p "$OUT/embed" "$OUT/apk"
    cd "$ROOT"
    EXPO_PUBLIC_STORE_DEMO=1 CI=1 bunx expo export:embed --platform android --dev false --reset-cache \
      --entry-file "$(node -e "require('expo/scripts/resolveAppEntry')" "$ROOT" android absolute)" \
      --bundle-output "$OUT/embed/index.js" --assets-dest "$OUT/embed/res" > "$OUT/embed.log" 2>&1
    mkdir -p "$OUT/apk/assets"
    node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -w -O -emit-binary -out "$OUT/apk/assets/index.android.bundle" "$OUT/embed/index.js"
    cp "$BASE" "$OUT/unsigned.apk"
    (cd "$OUT/apk" && zip -q -0 ../unsigned.apk assets/index.android.bundle)
    "$BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
    "$BT/apksigner" sign --ks "$HOME/runner/work/paycheck-planner/_dev-android/android/app/debug.keystore" \
      --ks-pass pass:android --key-pass pass:android --ks-key-alias androiddebugkey --out "$OUT/app-demo.apk" "$OUT/aligned.apk"
    echo "$OUT/app-demo.apk"
    ;;
  phone)  cd "$ROOT" && APK=$OUT/app-demo.apk bun store:play phone ;;
  promo)  cd "$ROOT" && APK=$OUT/app-demo.apk KEEP_RAW=1 bun store:play promo ;;
  sheets) cd "$ROOT" && bun store:play sheets /tmp/pp562/sheets ;;
  *) echo "usage: capture.sh demo-apk|phone|promo|sheets"; exit 1 ;;
esac
