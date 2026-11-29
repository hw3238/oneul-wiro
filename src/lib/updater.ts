import { APP_VERSION, APP_VERSION_CODE, APK_URL, isNativeApp, versionJsonUrl } from './version';

/** releases/version.json 의 형태 */
export type VersionInfo = {
  version: string;
  versionCode: number;
  apkUrl: string;
  releaseNotes: string;
  updatedAt: string;
};

/** 지금 사용자에게 알릴 업데이트 */
export type UpdateInfo = {
  /** apk = 앱 안에서 새 APK 내려받기, web = 새로고침으로 즉시 반영 */
  kind: 'apk' | 'web';
  version: string;
  versionCode: number;
  apkUrl: string;
  releaseNotes: string;
};

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** 서버 응답을 안전하게 해석한다. 형식이 어긋나면 null(조용히 무시). */
export function parseVersionInfo(raw: unknown): VersionInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const version = text(o.version);
  if (!version) return null;
  const codeRaw = o.versionCode ?? o.version_code;
  const versionCode =
    typeof codeRaw === 'number' ? Math.trunc(codeRaw) : Number.parseInt(text(codeRaw), 10);
  if (!Number.isFinite(versionCode)) return null;
  return {
    version,
    versionCode,
    apkUrl: text(o.apkUrl) || text(o.apk) || APK_URL,
    releaseNotes: text(o.releaseNotes),
    updatedAt: text(o.updatedAt) || text(o.releasedAt),
  };
}

/** '1.0.10' → [1, 0, 10]. 앞의 v 는 무시한다. */
export function parseVersion(value: string): number[] {
  return value
    .replace(/^v/i, '')
    .split(/[.\-+]/)
    .map((part) => {
      const n = Number.parseInt(part, 10);
      return Number.isFinite(n) ? n : 0;
    });
}

/** remote 가 current 보다 새 버전인가 */
export function isNewerVersion(remote: string, current: string): boolean {
  const a = parseVersion(remote);
  const b = parseVersion(current);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return false;
}

/**
 * 서버 버전과 지금 버전을 비교해 알릴 업데이트를 고른다.
 * - APK: versionCode 가 더 높을 때만 (같거나 낮으면 아무것도 띄우지 않는다)
 * - 웹: 배포된 version 이 지금 로드된 버전보다 새로울 때
 */
export function decideUpdate(
  remote: VersionInfo,
  current: { version: string; versionCode: number } = { version: APP_VERSION, versionCode: APP_VERSION_CODE },
  native: boolean = isNativeApp(),
): UpdateInfo | null {
  const worth = native ? remote.versionCode > current.versionCode : isNewerVersion(remote.version, current.version);
  if (!worth) return null;
  return {
    kind: native ? 'apk' : 'web',
    version: remote.version,
    versionCode: remote.versionCode,
    apkUrl: remote.apkUrl,
    releaseNotes: remote.releaseNotes,
  };
}

type FetchLike = (input: string, init?: { cache?: string }) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

export type CheckOptions = {
  current?: { version: string; versionCode: number };
  native?: boolean;
  /** 조회 주소(테스트에서 갈아끼운다) */
  url?: string;
  fetchImpl?: FetchLike;
  now?: () => number;
};

/**
 * 백그라운드 버전 확인. 캐시를 우회하고, 네트워크·형식 오류는 조용히 null 로 넘긴다.
 * 앱을 쓰는 흐름을 절대 막지 않는다.
 */
export async function checkForUpdate(options: CheckOptions = {}): Promise<UpdateInfo | null> {
  const current = options.current ?? { version: APP_VERSION, versionCode: APP_VERSION_CODE };
  const native = options.native ?? isNativeApp();
  const base = options.url ?? versionJsonUrl();
  const doFetch: FetchLike | undefined =
    options.fetchImpl ?? (typeof fetch === 'function' ? (fetch as unknown as FetchLike) : undefined);
  if (!doFetch) return null;

  const stamp = (options.now ?? Date.now)();
  const url = `${base}${base.includes('?') ? '&' : '?'}t=${stamp}`;
  try {
    const res = await doFetch(url, { cache: 'no-store' });
    if (!res || !res.ok) return null;
    const info = parseVersionInfo(await res.json());
    if (!info) return null;
    return decideUpdate(info, current, native);
  } catch {
    return null;
  }
}
