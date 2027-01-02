# Source after runner sim acquire prepares the rebuilt debug client and Metro.
# Export D and METRO_URL from the assignment. Use only sample data and the mock store.
# Clear state via settings.yaml. Capture Welcome before Try with sample data.
# Open Settings from the gear, scroll to Behavior. Change Light/Dark under Appearance.
# On Brightline tap Internet's link, close Safari with Done or pull from the toolbar.
# Repeat inside the paycheck. Cancel by Not yet, scrim or pull. Tap amount for Pro,
# use -proStoreMock true -proStoreMockOwned true on relaunch for editing. Change 70
# to 83.25 and confirm. Check the balance, paid row, already-paid tap and both switches.
# Record with simctl io recordVideo, stop via SIGINT, trim each close and slow with ffmpeg setpts.
C=docs/handoff/paycheck-planner-565-captures
A=com.johnhaup.paycheckplanner
shot() {
  sleep 1
  xcrun simctl io "$D" screenshot "$C/$1.png" &&
  git add "$C/capture.sh" "$C/$1.png" && git commit -qm "Capture $1 for payment prompt review" &&
  sips -Z 420 "$C/$1.png" --out preview.png >/dev/null
}
flow() {
  printf 'appId: %s\n---\n%s\n' "$A" "$1" >manual.yaml
  maestro --udid "$D" test manual.yaml
}
reopen() {
  xcrun simctl launch --terminate-running-process "$D" "$A" --initialUrl "$METRO_URL" -skipTips true -EXDevMenuShowsAtLaunch NO -EXDevMenuShowFloatingActionButton NO -EXDevMenuIsOnboardingFinished YES -proStoreMock true "$@"
}
record_flow() {
  local name=$1
  xcrun simctl io "$D" recordVideo --codec=h264 --force "$name.mov" >video.log 2>&1 &
  local recorder=$!
  flow "$2" >"$name.log" 2>&1
  sleep 1
  kill -INT $recorder
  wait $recorder
  tail -6 "$name.log"
}
# Keep the Paychecks Done and Pay date swipe in sequence.
make_clips() {
  ffmpeg -v error -y -ss 14.8 -t 2.8 -i card.mov -ss 25.1 -t 3.3 -i detail.mov -filter_complex '[0:v]fps=60,scale=720:-2,setsar=1[a];[1:v]fps=60,scale=720:-2,setsar=1[b];[a][b]concat=n=2:v=1:a=0' -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags faststart "$C/real.mp4"
  ffmpeg -v error -y -i "$C/real.mp4" -vf 'setpts=4*PTS' -r 30 -c:v libx264 -crf 17 -movflags faststart "$C/slow.mp4"
}
