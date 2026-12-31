# PLAYABLE APP 2026-12-31
Census: PWA existed (manifest+SW) but icons were 256x320 player.png + SVG (not installable-grade), no install prompt, SW shell missed 138 core js/data/icon files.
Fixed: icons 192/512/maskable/apple-touch from Zack player art on ink; manifest icons+screenshot 960x540; js/install.js beforeinstallprompt INSTALL button + iOS instructions; index apple/mobile meta; SW precache +138.
Android: no JDK/Android SDK on VM -> no APK built (UNKNOWN until build box). TWA + Capacitor configs in packaging/android. Tonight path = PWA install from play.cutecity.cc (needs deploy lane to ship these files live).
PC: packaging/pc Electron config+main (local server, portable exe/AppImage via electron-builder). Zip launchers Windows .bat/Linux .sh/Mac .command via python http.server.
Zip: ~/workspace/your_files/skidz-playable-pc-android-2026-12-31.zip 113,557,185 bytes SHA256 6c5ef6c07810fae47bcb9ef21ff31561daafb694a887855ad6d9195e5c2f9ddc, 744 entries, testzip clean. Pack copy only: 207 building/park PNGs downscaled to 768px (originals untouched) — client 371M would not fit /tmp and is a fat download; still 113M mostly audio/art.
Verify: boot_test 180 frames OK (pre-pack); pack serve 200 manifest/sw/install/icon/main; zip integrity clean. Root / curl 000 in one probe (server race), index.html present in zip 11,246 bytes.
