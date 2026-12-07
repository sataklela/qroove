#!/usr/bin/env bash
# Builds and installs "Qroove Alpha" (com.sataklela.qroove.alpha): the app shell pointed at the dev
# server, for UI work on a real phone. Run `pnpm dev` first. Usage: scripts/android-alpha.sh <adb-serial>
set -euo pipefail
cd "$(dirname "$0")/../apps/mobile"
SERIAL=${1:?adb serial, e.g. 100.83.71.18:37805}
pnpm exec cap sync android >/dev/null
ASSETS=android/app/src/alpha/assets
mkdir -p "$ASSETS"
node -e '
const c = require("./android/app/src/main/assets/capacitor.config.json");
c.server = { ...c.server, url: "http://localhost:5173", cleartext: true };
require("fs").writeFileSync(process.argv[1], JSON.stringify(c, null, 2));
' "$ASSETS/capacitor.config.json"
(cd android && ./gradlew --no-daemon -q assembleAlpha)
adb -s "$SERIAL" reverse tcp:5173 tcp:5173
adb -s "$SERIAL" install -r android/app/build/outputs/apk/alpha/app-alpha.apk
