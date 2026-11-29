#!/usr/bin/env bash
# 《오늘의 위로 벽》 배포 스크립트
#   웹 빌드 + Android APK 빌드 → gh-pages(dist, releases/oneul-wiro.apk, version.json) 배포
#   실행: bash scripts/deploy.sh [--web-only]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export PATH="/workspace/.deps/node/node-v20.18.1-linux-x64/bin:/workspace/.deps/jdk17/jdk-17.0.21.1+2/bin:$PATH"
export JAVA_HOME="${JAVA_HOME:-/workspace/.deps/jdk17/jdk-17.0.21.1+2}"
export ANDROID_HOME="${ANDROID_HOME:-/workspace/.deps/android-sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export GRADLE_USER_HOME="${GRADLE_USER_HOME:-/workspace/.deps/gradle-home}"
export HOME="${HOME:-/workspace}"

REPO="https://github.com/hw3238/oneul-wiro.git"
VERSION="$(node -p "require('./package.json').version")"
WEB_ONLY="${1:-}"

echo "▶ 웹 빌드 (base=/oneul-wiro/)"
npm run build

if [ "$WEB_ONLY" != "--web-only" ]; then
  echo "▶ APK 빌드"
  npm run build:apk
  rm -rf android/app/src/main/assets/public
  mkdir -p android/app/src/main/assets/public
  cp -r dist-apk/* android/app/src/main/assets/public/
  (cd android && echo "sdk.dir=$ANDROID_HOME" > local.properties && ./gradlew assembleDebug -x lint --no-daemon -q)
  cp android/app/build/outputs/apk/debug/app-debug.apk /workspace/downloads/oneul-wiro.apk
fi

echo "▶ gh-pages 배포"
STAGE=".deploy-stage-$(date +%s)"
rm -rf .deploy-stage-* 2>/dev/null || true
mkdir -p "$STAGE/releases"
cp -r dist/* "$STAGE/"
touch "$STAGE/.nojekyll"
APK_SIZE=0
if [ -f /workspace/downloads/oneul-wiro.apk ]; then
  cp /workspace/downloads/oneul-wiro.apk "$STAGE/releases/oneul-wiro.apk"
  APK_SIZE=$(stat -c %s /workspace/downloads/oneul-wiro.apk)
fi
cat > "$STAGE/version.json" <<JSON
{
  "app": "oneul-wiro",
  "name": "오늘의 위로 벽",
  "version": "$VERSION",
  "versionCode": 1,
  "web": "https://hw3238.github.io/oneul-wiro/",
  "apk": "https://hw3238.github.io/oneul-wiro/releases/oneul-wiro.apk",
  "apkSize": $APK_SIZE,
  "releasedAt": "$(date +%Y-%m-%d)"
}
JSON

cd "$STAGE"
git init -b gh-pages -q
git config user.name COTA
git config user.email deploy@local
git add -A
git commit -q -m "deploy: oneul-wiro v$VERSION (web + APK)"
env -u GH_TOKEN git push -f "$REPO" gh-pages
cd "$ROOT"
rm -rf "$STAGE" 2>/dev/null || true
echo "✓ 완료 — https://hw3238.github.io/oneul-wiro/"
