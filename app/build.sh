#!/usr/bin/env bash
# Builds app/out/vndxs.apk with the Android SDK tools only (no Gradle, no libraries).
set -euo pipefail
cd "$(dirname "$0")"
: "${VERSION:?}" "${APP_REPO:?}" "${KEYSTORE:?}" "${KEYSTORE_PASSWORD:?}"
JAR=${ANDROID_JAR:-$(ls "$ANDROID_HOME"/platforms/android-*/android.jar | sort -V | tail -1)}
if [ -n "${ANDROID_HOME:-}" ]; then PATH="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1):$PATH"; fi
rm -rf out && mkdir -p out/assets out/classes
cp assets/*.js ../public/style.css ../public/app.js out/assets/
sed 's#<script src="app.js"></script>#<script src="config.js"></script><script src="shim.js"></script><script src="app.js"></script><script src="after.js"></script>#' ../public/index.html > out/assets/index.html
grep -q after.js out/assets/index.html
echo "const CATALOG_URL = 'https://raw.githubusercontent.com/$APP_REPO/main/catalog.json';" > out/assets/config.js
echo "$APP_REPO" > out/assets/repo.txt
javac --release 8 -encoding utf-8 -classpath "$JAR" -d out/classes java/com/vndxs/app/*.java
if command -v d8 >/dev/null; then d8 --min-api 24 --lib "$JAR" --output out $(find out/classes -name '*.class')
else dalvik-exchange --dex --min-sdk-version=24 --output=out/classes.dex out/classes; fi
aapt package -f -M AndroidManifest.xml -S res -A out/assets -I "$JAR" -F out/raw.apk \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "$VERSION" --version-name "1.$VERSION"
(cd out && zip -qj raw.apk classes.dex)
zipalign -f 4 out/raw.apk out/aligned.apk
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASSWORD --out out/vndxs.apk out/aligned.apk
apksigner verify out/vndxs.apk
