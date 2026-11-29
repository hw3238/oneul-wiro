import { describe, expect, it } from 'vitest';
import {
  checkForUpdate,
  decideUpdate,
  isNewerVersion,
  parseVersion,
  parseVersionInfo,
  type VersionInfo,
} from './updater';

const current = { version: '1.0.1', versionCode: 2 };

function info(over: Partial<VersionInfo> = {}): VersionInfo {
  return {
    version: '1.0.1',
    versionCode: 2,
    apkUrl: 'https://hw3238.github.io/oneul-wiro/releases/oneul-wiro.apk',
    releaseNotes: '인앱 업데이트 확인',
    updatedAt: '2026-11-29T03:00:00Z',
    ...over,
  };
}

function fakeFetch(payload: unknown, ok = true) {
  const calls: string[] = [];
  const impl = async (url: string) => {
    calls.push(url);
    return { ok, json: async () => payload };
  };
  return { impl, calls };
}

describe('버전 비교', () => {
  it('버전 문자열을 숫자 배열로 읽는다', () => {
    expect(parseVersion('1.0.1')).toEqual([1, 0, 1]);
    expect(parseVersion('v2.3')).toEqual([2, 3]);
    expect(parseVersion('1.0.10')).toEqual([1, 0, 10]);
  });

  it('자릿수가 늘어도 큰 수를 새 버전으로 본다', () => {
    expect(isNewerVersion('1.0.2', '1.0.1')).toBe(true);
    expect(isNewerVersion('1.0.10', '1.0.9')).toBe(true);
    expect(isNewerVersion('1.1.0', '1.0.9')).toBe(true);
    expect(isNewerVersion('1.0.1', '1.0.1')).toBe(false);
    expect(isNewerVersion('1.0.1', '1.0.2')).toBe(false);
  });
});

describe('version.json 해석', () => {
  it('필수 필드를 읽는다', () => {
    const parsed = parseVersionInfo({
      version: '1.0.1',
      versionCode: 2,
      apkUrl: 'https://example.com/a.apk',
      releaseNotes: '업데이트',
      updatedAt: '2026-11-29T12:00:00Z',
    });
    expect(parsed).toEqual({
      version: '1.0.1',
      versionCode: 2,
      apkUrl: 'https://example.com/a.apk',
      releaseNotes: '업데이트',
      updatedAt: '2026-11-29T12:00:00Z',
    });
  });

  it('예전 형식(apk·releasedAt)도 읽는다', () => {
    const parsed = parseVersionInfo({ version: '1.0.0', versionCode: 1, apk: 'https://example.com/old.apk', releasedAt: '2026-11-29' });
    expect(parsed?.apkUrl).toBe('https://example.com/old.apk');
    expect(parsed?.updatedAt).toBe('2026-11-29');
  });

  it('형식이 어긋나면 null', () => {
    expect(parseVersionInfo(null)).toBeNull();
    expect(parseVersionInfo({})).toBeNull();
    expect(parseVersionInfo({ version: '1.0.1' })).toBeNull();
    expect(parseVersionInfo({ versionCode: 2 })).toBeNull();
    expect(parseVersionInfo('1.0.1')).toBeNull();
  });
});

describe('업데이트 판단', () => {
  it('APK: versionCode 가 높으면 APK 업데이트를 권한다', () => {
    const picked = decideUpdate(info({ version: '1.0.2', versionCode: 3 }), current, true);
    expect(picked?.kind).toBe('apk');
    expect(picked?.version).toBe('1.0.2');
    expect(picked?.apkUrl).toContain('oneul-wiro.apk');
  });

  it('APK: versionCode 가 같거나 낮으면 배너를 띄우지 않는다', () => {
    expect(decideUpdate(info(), current, true)).toBeNull();
    expect(decideUpdate(info({ versionCode: 1, version: '0.9.9' }), current, true)).toBeNull();
  });

  it('웹: 배포 버전이 다르면(새 배포) 새로고침을 권한다', () => {
    const picked = decideUpdate(info({ version: '1.0.2', versionCode: 3 }), current, false);
    expect(picked?.kind).toBe('web');
    expect(picked?.version).toBe('1.0.2');
  });

  it('웹: 같은 버전이면 조용하다', () => {
    expect(decideUpdate(info(), current, false)).toBeNull();
  });
});

describe('백그라운드 버전 확인', () => {
  it('캐시를 피하려고 타임스탬프를 붙여 조회한다', async () => {
    const { impl, calls } = fakeFetch({ version: '1.0.2', versionCode: 3 });
    const found = await checkForUpdate({
      current,
      native: true,
      url: 'https://hw3238.github.io/oneul-wiro/releases/version.json',
      fetchImpl: impl,
      now: () => 1795924607000,
    });
    expect(calls[0]).toBe('https://hw3238.github.io/oneul-wiro/releases/version.json?t=1795924607000');
    expect(found?.version).toBe('1.0.2');
  });

  it('새 버전이 없으면 null', async () => {
    const { impl } = fakeFetch({ version: '1.0.1', versionCode: 2 });
    expect(await checkForUpdate({ current, native: true, url: 'https://x/y.json', fetchImpl: impl })).toBeNull();
  });

  it('응답 실패·형식 오류·네트워크 오류는 조용히 무시한다', async () => {
    const notOk = await checkForUpdate({
      current,
      native: true,
      url: 'https://x/y.json',
      fetchImpl: fakeFetch({}, false).impl,
    });
    expect(notOk).toBeNull();

    const garbage = await checkForUpdate({
      current,
      native: true,
      url: 'https://x/y.json',
      fetchImpl: fakeFetch('<html>404</html>').impl,
    });
    expect(garbage).toBeNull();

    const broken = await checkForUpdate({
      current,
      native: true,
      url: 'https://x/y.json',
      fetchImpl: async () => {
        throw new Error('offline');
      },
    });
    expect(broken).toBeNull();
  });

  it('웹에서는 버전 문자열만으로 판단한다', async () => {
    const { impl } = fakeFetch({ version: '1.0.2', versionCode: 2 });
    const found = await checkForUpdate({ current, native: false, url: 'https://x/y.json', fetchImpl: impl });
    expect(found?.kind).toBe('web');
    expect(found?.version).toBe('1.0.2');
  });
});
