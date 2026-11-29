/**
 * 앱 버전의 단일 출처.
 * package.json · android/app/build.gradle · releases/version.json 과 항상 같게 유지한다.
 */
export const APP_VERSION = '1.0.1';
export const APP_VERSION_CODE = 2;

/** 배포 서버의 버전 정보 주소 (APK 는 원격 절대 주소로 조회한다) */
export const REMOTE_VERSION_URL = 'https://hw3238.github.io/oneul-wiro/releases/version.json';
export const APK_URL = 'https://hw3238.github.io/oneul-wiro/releases/oneul-wiro.apk';

/** 지금 Capacitor 네이티브(APK) 껍데기에서 돌고 있는지 */
export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  const forced = (window as unknown as { __wiroForceNative?: boolean }).__wiroForceNative;
  if (forced === true) return true;
  return Boolean(window.Capacitor?.isNativePlatform?.());
}

/**
 * 버전 정보(version.json)를 조회할 주소.
 * - APK: 원격 절대 주소
 * - 웹: 배포 base 기준 상대 주소(예: /oneul-wiro/releases/version.json)
 */
export function versionJsonUrl(): string {
  if (isNativeApp()) return REMOTE_VERSION_URL;
  const envBase =
    typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env.BASE_URL as string | undefined) : undefined;
  const base = envBase && envBase.length ? envBase : '/';
  if (typeof location === 'undefined') return `${base.replace(/\/$/, '')}/releases/version.json`;
  return new URL('releases/version.json', new URL(base, location.href)).href;
}
