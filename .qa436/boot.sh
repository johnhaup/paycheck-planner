source .qa436/env
setsid emulator -avd $1 -port ${port:-5580} -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader_indirect >.qa436/$1.log 2>&1 </dev/null &
until [[ $(s getprop sys.boot_completed 2>/dev/null) = 1 ]]; do sleep 1; done
a install -r ../_dev-android/android/app/build/outputs/apk/release/app-release.apk
s settings put system font_scale 2.0
s am start -n $p/.MainActivity
sleep 3
s wm size
wait
