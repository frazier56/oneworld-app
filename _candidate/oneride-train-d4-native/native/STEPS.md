# Android build steps for the native background-location release (do not run until Lee says go)
Version: next is versionCode 24, versionName 1.4.0. Source project: /home/claude/android-build/project (cloud) or the Windows copy in C:\dev\OneWorld-Android.
1. `cd project && npm install --save-exact @capgo/background-geolocation@8.6.5` (adds the dependency; Capacitor stays 8.5.3).
2. Apply native/capacitor.config.diff (android.useLegacyBridge true). Apply native/android-strings-additions.xml (channel name EN/ES).
3. `./rebuild.sh 24 1.4.0` (runs npm ci, cap sync android, gradle bundleRelease, signs with the upload key). Needs JDK 21, Android SDK 36.
4. Check the merged manifest: `unzip -p one-world-1.4.0-vc24.aab base/manifest/AndroidManifest.xml | strings` contains FOREGROUND_SERVICE_LOCATION and foregroundServiceType=location and does NOT contain ACCESS_BACKGROUND_LOCATION.
5. Install on a real phone (bundletool or internal testing track) and run the phone checks in the plan doc. Only then upload to Play (Lee/Play Console step).
iOS (separate, needs a Mac build): add the plugin, apply native/ios-Info.plist-additions.xml, `npx cap sync ios`, archive.
The live web side (this branch) works without the new app: old apps keep the old behaviour. Installed app loads the live site (capacitor.config server.url), so the web side reaches every phone as soon as it is released.
