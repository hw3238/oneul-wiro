#!/usr/bin/env bash
# 《오늘의 위로 벽》 배포 스크립트
#   웹 빌드 + Android APK 빌드 → gh-pages(dist, releases/oneul-wiro.apk, releases/version.json) 배포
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
# APK 메타데이터(build.gradle)에서 versionCode·versionName 을 읽어 version.json 과 일치시킨다
VERSION_CODE="$(grep -m1 'versionCode' android/app/build.gradle | grep -oE '[0-9]+' | head -1)"
VERSION_NAME="$(grep -m1 'versionName' android/app/build.gradle | sed -E 's/.*versionName[[:space:]]*"([^"]+)".*/\1/')"
[ -n "$VERSION_CODE" ] || VERSION_CODE=1
[ -n "$VERSION_NAME" ] || VERSION_NAME="$VERSION"
VERSION="$VERSION_NAME"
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
rm -rf .deploy-stage .deploy-stage-* 2>/dev/null || true
mkdir -p "$STAGE/releases"
cp -r dist/* "$STAGE/"
touch "$STAGE/.nojekyll"
APK_SIZE=0
if [ -f /workspace/downloads/oneul-wiro.apk ]; then
  cp /workspace/downloads/oneul-wiro.apk "$STAGE/releases/oneul-wiro.apk"
  APK_SIZE=$(stat -c %s /workspace/downloads/oneul-wiro.apk)
fi
RELEASE_NOTES="$( (cat release-notes.txt 2>/dev/null || true) | tr '\n' ' ' | sed -E 's/[[:space:]]+/ /g; s/^ //; s/ $//' )"
[ -n "$RELEASE_NOTES" ] || RELEASE_NOTES="새 버전이 준비되었어요."
UPDATED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
VERSION_JSON_DIR="$STAGE" VERSION="$VERSION" VERSION_CODE="$VERSION_CODE" \
  RELEASE_NOTES="$RELEASE_NOTES" UPDATED_AT="$UPDATED_AT" APK_SIZE="$APK_SIZE" node -e '
const fs = require("fs");
const dir = process.env.VERSION_JSON_DIR;
const info = {
  app: "oneul-wiro",
  name: "오늘의 위로 벽",
  version: process.env.VERSION,
  versionCode: Number(process.env.VERSION_CODE),
  apkUrl: "https://hw3238.github.io/oneul-wiro/releases/oneul-wiro.apk",
  releaseNotes: process.env.RELEASE_NOTES,
  updatedAt: process.env.UPDATED_AT,
  web: "https://hw3238.github.io/oneul-wiro/",
  apk: "https://hw3238.github.io/oneul-wiro/releases/oneul-wiro.apk",
  apkSize: Number(process.env.APK_SIZE || 0),
  releasedAt: process.env.UPDATED_AT.slice(0, 10),
};
const body = JSON.stringify(info, null, 2) + "\n";
fs.mkdirSync(dir + "/releases", { recursive: true });
fs.writeFileSync(dir + "/releases/version.json", body);
// 앱 업데이트 확인은 releases/version.json 을 보지만, 예전 주소(root)도 함께 둔다
fs.writeFileSync(dir + "/version.json", body);
'
echo "  version.json → v$VERSION (code $VERSION_CODE)"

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
