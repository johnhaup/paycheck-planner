# Expenses and Pro regression captures

Acquire the runner simulator and use its installed dev build and Metro URL.
On that UDID, read the two keyboard preference flags, then set
`HardwareKeyboardLastSeen` and `AutomaticMinimizationEnabled` to NO in
`com.apple.keyboard.preferences` with simctl spawn defaults write.
Each flow launches the app again. Run expenses.yaml then pro.yaml with the
assigned UDID and METRO_URL. Read the captures for the Internet due-day
update and the paycheck amount override, and the final expense and refund
screens. The historical before captures are private on mbp-512.
