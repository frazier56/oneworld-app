# MED5 candidate: music, viewer look, upload choices, social section
Not released. Base: main 985eec8c (build 20261222200000-lock1). No server change. Build id not bumped.

Apply:   python3 -I med5_patch.py <app-root> [A|B]     (B is the chosen look; every edit must match once or nothing is written)
Files:   index-WguBc3sX.js, PostScreen-ObzV1.js
Works with or without MED4, in either order.

Test (Playwright for Python, Pillow; mocks only, nothing reaches a server). Run one at a time:
  export APP=<patched app root> BASE=<unpatched index-WguBc3sX.js> SHOTS=<folder>/
  python3 t/b.py         144 photo checks (Restore expectations changed: it now asks Public or Private)
  python3 t/home.py      14 OneHome checks
  python3 t/med5.py      125 music, look, edit mode, keyboard, video sound
  python3 t/choices.py   upload choices and private badge (86 with MIX=<bundle with MED4 on top>, 84 without)
  python3 t/social.py    290 filter icon, Archive text, View archive, restore question
  python3 t/variants.py  screens of looks A and B (VA=<bundle patched with A>)

MED4: the one place it connects is owUpHide() in the bundle. It calls owMvSet([post],"private") if that function exists. Without MED4 a private upload's file can still be opened by its direct link.
