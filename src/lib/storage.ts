import type { LocalRecord, Mood } from './types';
import { normalizeMood } from './engine';

const K = {
  token: 'wiro:token',
  records: 'wiro:records',
  hearts: 'wiro:hearts',
  bgm: 'wiro:bgm',
  nickname: 'wiro:name',
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장 공간이 없으면 조용히 넘어간다 */
  }
}

export function uuid(): string {
  const c = globalThis.crypto;
  if (c && 'randomUUID' in c) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** 익명 사용자 식별 토큰 — 서버에는 이 값만 남고 개인정보는 저장되지 않는다 */
export function getToken(): string {
  let token = '';
  try {
    token = localStorage.getItem(K.token) ?? '';
  } catch {
    token = '';
  }
  if (!token) {
    token = `wiro-${uuid()}`;
    try {
      localStorage.setItem(K.token, token);
    } catch {
      /* noop */
    }
  }
  return token;
}

export function loadRecords(): LocalRecord[] {
  return read<LocalRecord[]>(K.records, []);
}

export function saveRecord(record: LocalRecord): LocalRecord[] {
  const all = loadRecords();
  const next = [record, ...all.filter((r) => r.id !== record.id)].slice(0, 400);
  write(K.records, next);
  return next;
}

export function updateRecord(id: string, patch: Partial<LocalRecord>): LocalRecord[] {
  const next = loadRecords().map((r) => (r.id === id ? { ...r, ...patch } : r));
  write(K.records, next);
  return next;
}

export function replaceRecords(list: LocalRecord[]): LocalRecord[] {
  const next = list.slice(0, 400);
  write(K.records, next);
  return next;
}

export function removeRecord(id: string): LocalRecord[] {
  const next = loadRecords().filter((r) => r.id !== id);
  write(K.records, next);
  return next;
}

export function mergeRemoteRecords(remote: LocalRecord[]): LocalRecord[] {
  const local = loadRecords();
  const byId = new Map<string, LocalRecord>();
  [...remote, ...local].forEach((r) => {
    const prev = byId.get(r.id);
    if (!prev || (prev.posted === false && r.posted)) byId.set(r.id, { ...prev, ...r });
  });
  const next = [...byId.values()].sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1)).slice(0, 400);
  write(K.records, next);
  return next;
}

export function loadHearts(): Record<string, number> {
  return read<Record<string, number>>(K.hearts, {});
}

export function markHeart(postId: string, hearts: number): Record<string, number> {
  const all = loadHearts();
  all[postId] = hearts;
  write(K.hearts, all);
  return all;
}

export type BgmPrefs = { on: boolean; mode: 'piano' | 'rain' | 'fire' };

export function loadBgm(): BgmPrefs {
  return read<BgmPrefs>(K.bgm, { on: false, mode: 'piano' });
}

export function saveBgm(prefs: BgmPrefs) {
  write(K.bgm, prefs);
}

export function loadNickname(): string {
  return read<string>(K.nickname, '');
}

export function saveNickname(name: string) {
  write(K.nickname, name);
}

export function moodOf(record: { mood: string }): Mood {
  return normalizeMood(record.mood);
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function timeKey(d = new Date()): string {
  return `${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`;
}
