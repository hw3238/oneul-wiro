import { beforeEach, describe, expect, it } from 'vitest';
import type { LocalRecord } from './types';
import {
  getToken,
  loadBgm,
  loadHearts,
  loadRecords,
  markHeart,
  mergeRemoteRecords,
  removeRecord,
  replaceRecords,
  saveBgm,
  saveRecord,
  todayKey,
  updateRecord,
} from './storage';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(k: string) {
    return this.map.has(k) ? (this.map.get(k) as string) : null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
  clear() {
    this.map.clear();
  }
  key(i: number) {
    return Array.from(this.map.keys())[i] ?? null;
  }
  get length() {
    return this.map.size;
  }
}

(globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();

function record(id: string, date = '2026-11-29'): LocalRecord {
  return {
    id,
    postId: null,
    date,
    time: '21:10',
    mood: '지침',
    content: '오늘 하루도 고생했어요',
    title: '오늘도 버텨낸 너에게',
    letter: '편지 본문',
    quote: '버티는 것도 나아가는 것 중 하나야.',
    posted: false,
    flown: false,
    hearts: 0,
  };
}

describe('로컬 기록 저장소', () => {
  beforeEach(() => localStorage.clear());

  it('익명 토큰은 한 번 만들면 유지된다', () => {
    const a = getToken();
    const b = getToken();
    expect(a).toBe(b);
    expect(a.startsWith('wiro-')).toBe(true);
  });

  it('기록을 저장하고 갱신한다', () => {
    saveRecord(record('1'));
    expect(loadRecords()).toHaveLength(1);
    updateRecord('1', { posted: true, postId: 'p1' });
    const [saved] = loadRecords();
    expect(saved.posted).toBe(true);
    expect(saved.postId).toBe('p1');
  });

  it('같은 id는 중복 저장되지 않는다', () => {
    saveRecord(record('1'));
    saveRecord(record('1'));
    expect(loadRecords()).toHaveLength(1);
  });

  it('최신 기록이 앞에 온다', () => {
    saveRecord(record('1', '2026-11-01'));
    saveRecord(record('2', '2026-11-29'));
    const list = loadRecords();
    expect(list[0].id).toBe('2');
  });

  it('원격 기록을 병합한다', () => {
    saveRecord(record('1'));
    const merged = mergeRemoteRecords([record('1'), record('2', '2026-11-28')]);
    expect(merged).toHaveLength(2);
    expect(loadRecords()).toHaveLength(2);
  });

  it('기록을 지우고 전체 교체한다', () => {
    saveRecord(record('1'));
    saveRecord(record('2'));
    removeRecord('1');
    expect(loadRecords().map((r) => r.id)).toEqual(['2']);
    replaceRecords([record('3'), record('4')]);
    expect(loadRecords()).toHaveLength(2);
  });

  it('토닥 하트 수를 기억한다', () => {
    markHeart('p1', 12);
    expect(loadHearts()).toEqual({ p1: 12 });
  });

  it('배경음 설정을 저장한다', () => {
    expect(loadBgm()).toEqual({ on: false, mode: 'piano' });
    saveBgm({ on: true, mode: 'rain' });
    expect(loadBgm()).toEqual({ on: true, mode: 'rain' });
  });

  it('오늘 날짜 키를 만든다', () => {
    expect(todayKey(new Date('2026-11-29T23:59:00+09:00'))).toBe('2026-11-29');
    expect(todayKey(new Date('2026-01-05T00:00:00+09:00'))).toBe('2026-01-05');
  });
});
