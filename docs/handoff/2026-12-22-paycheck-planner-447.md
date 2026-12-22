# Currency count verification · #447

API 35 Release. Maestro Paychecks, Income, Settings and Smoke passed. Expenses passed
after disabling the Gboard stylus tutorial. Pro is iOS only.
Sample Brightline → add Rent moved $883 to −$767 as assigned went $1,097 to $2,747.
No baseline jump or clipped digit at the swap in recorded frames. The final warning
appeared while the balance was still positive. Filed #458. No app changes.
TalkBack focused the final balance and warning. The accessibility tree had −$767.00.
Removing Rent with animations disabled faded between endpoints. Card, touch targets,
Income and Expenses totals checked. English, Arabic and Bengali at 1× and 2×.
Bengali count recorded at 380 dpi to fit Rent. No frame rate claim.

![Balances and totals](447/labels.jpg)
![Normal and large text](447/locales.jpg)
![Rent frame sequence](447/rentall.jpg)
![Native digits](447/bengal-review.jpg)
![Reduced motion](447/reduce-review.jpg)
