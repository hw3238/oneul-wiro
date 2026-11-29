import { useMemo, useState } from 'react';
import type { LocalRecord } from '../lib/types';
import { MOODS, MOOD_META, type Mood } from '../lib/types';
import { normalizeMood } from '../lib/engine';
import { ChevronLeft, ChevronRight, CalendarIcon } from './Icons';
import { Modal, MoodIcon } from './ui';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

function ymd(y: number, m: number, d: number): string {
  return `${y}-${`${m + 1}`.padStart(2, '0')}-${`${d}`.padStart(2, '0')}`;
}

function todayKey(): string {
  const n = new Date();
  return ymd(n.getFullYear(), n.getMonth(), n.getDate());
}

function streakOf(days: Set<string>): number {
  let streak = 0;
  const cursor = new Date();
  // 오늘 기록이 없으면 어제부터 센다
  if (!days.has(todayKey())) cursor.setDate(cursor.getDate() - 1);
  for (;;) {
    const key = ymd(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
    if (!days.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function CalendarScreen({
  records,
  onWrite,
}: {
  records: LocalRecord[];
  onWrite: () => void;
}) {
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selected, setSelected] = useState<string>(todayKey());
  const [opened, setOpened] = useState<LocalRecord | null>(null);

  const byDate = useMemo(() => {
    const map = new Map<string, LocalRecord[]>();
    records.forEach((r) => {
      const list = map.get(r.date) ?? [];
      list.push(r);
      map.set(r.date, list);
    });
    return map;
  }, [records]);

  const days = new Set(byDate.keys());
  const streak = streakOf(days);
  const first = new Date(cursor.y, cursor.m, 1).getDay();
  const total = new Date(cursor.y, cursor.m + 1, 0).getDate();

  const monthCount = records.filter((r) => r.date.startsWith(`${cursor.y}-${`${cursor.m + 1}`.padStart(2, '0')}`)).length;
  const moodCounts = MOODS.map((m) => ({ mood: m, n: records.filter((r) => normalizeMood(r.mood) === m).length }));
  const maxMood = Math.max(1, ...moodCounts.map((x) => x.n));
  const topMood = [...moodCounts].sort((a, b) => b.n - a.n)[0];

  const cells: Array<{ day: number; key: string } | null> = [];
  for (let i = 0; i < first; i += 1) cells.push(null);
  for (let d = 1; d <= total; d += 1) cells.push({ day: d, key: ymd(cursor.y, cursor.m, d) });
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedRecords = byDate.get(selected) ?? [];

  return (
    <div className="screen">
      <div className="wall-head">
        <div>
          <h2>내 마음 달력</h2>
          <p>적어둔 마음이 색으로 남아요</p>
        </div>
      </div>

      <div className="cal-card">
        <div className="cal-head">
          <span className="month" data-testid="cal-month">
            {cursor.y}년 {cursor.m + 1}월
          </span>
          <div className="cal-nav">
            <button
              type="button"
              onClick={() => setCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { ...c, m: c.m - 1 }))}
              aria-label="지난 달"
              data-testid="cal-prev"
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              onClick={() => setCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { ...c, m: c.m + 1 }))}
              aria-label="다음 달"
              data-testid="cal-next"
            >
              <ChevronRight />
            </button>
          </div>
        </div>

        <div className="cal-week">
          {WEEK.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>

        <div className="cal-grid" data-testid="calendar-grid">
          {cells.map((cell, i) => {
            if (!cell) return <div key={`e${i}`} className="cal-cell empty" />;
            const list = byDate.get(cell.key) ?? [];
            const isToday = cell.key === todayKey();
            const sel = cell.key === selected;
            const moods = Array.from(new Set(list.map((r) => normalizeMood(r.mood)))).slice(0, 3);
            return (
              <button
                key={cell.key}
                type="button"
                className={`cal-cell${isToday ? ' today' : ''}${sel ? ' sel' : ''}`}
                onClick={() => setSelected(cell.key)}
                aria-label={`${cell.day}일${list.length ? `, 기록 ${list.length}개` : ''}`}
                data-testid={`cal-day-${cell.key}`}
              >
                <span>{cell.day}</span>
                <span className="dots">
                  {moods.map((m) => (
                    <span key={m} className="dot" style={{ background: MOOD_META[m].fg }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        <div className="cal-legend">
          {MOODS.map((m) => (
            <span key={m}>
              <i style={{ background: MOOD_META[m].fg }} />
              {m}
            </span>
          ))}
        </div>
      </div>

      <div className="stat-row">
        <div className="stat">
          <div className="n" data-testid="stat-streak">{streak}</div>
          <div className="k">연속 기록 (일)</div>
        </div>
        <div className="stat">
          <div className="n">{monthCount}</div>
          <div className="k">이번 달 마음</div>
        </div>
        <div className="stat">
          <div className="n">{records.length}</div>
          <div className="k">전체 기록</div>
        </div>
      </div>

      <div className="day-list">
        <h3>
          {Number(selected.slice(5, 7))}월 {Number(selected.slice(8, 10))}일의 마음
        </h3>
        {selectedRecords.length === 0 && (
          <div className="empty-wall" data-testid="day-empty">
            <CalendarIcon />
            <div>이 날은 남겨둔 마음이 없어요.</div>
            <button type="button" className="btn-line" onClick={onWrite} style={{ marginTop: 12 }}>
              오늘 마음 적으러 가기
            </button>
          </div>
        )}
        {selectedRecords.map((r) => {
          const mood = normalizeMood(r.mood);
          return (
            <button
              key={r.id}
              type="button"
              className="day-item"
              onClick={() => setOpened(r)}
              data-testid="day-record"
            >
              <span className="time">{r.time}</span>
              <span className="body">
                <span className="snippet">
                  {r.flown ? '🍃 하늘로 날려 보낸 마음' : r.content || r.title}
                </span>
                <span className="mood-tag">
                  <MoodIcon mood={mood} />
                  {mood}
                  {r.posted && ' · 벽에 남김'}
                  {r.flown && ' · 날려 보냄'}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {records.length > 0 && (
        <div className="mood-bars">
          <h4>마음의 결 — 가장 자주 머문 감정은 {topMood.n > 0 ? `‘${topMood.mood}’` : '아직 없어요'}</h4>
          {moodCounts.map(({ mood, n }) => (
            <div key={mood} className="bar-row">
              <span>{mood}</span>
              <span className="bar-track">
                <span
                  className="bar-fill"
                  style={{ width: `${(n / maxMood) * 100}%`, background: MOOD_META[mood as Mood].fg }}
                />
              </span>
              <span style={{ textAlign: 'right' }}>{n}</span>
            </div>
          ))}
        </div>
      )}

      {opened && (
        <Modal title="그날의 마음" onClose={() => setOpened(null)} testId="record-modal">
          <div className="post-full">
            <div className="pf-meta">
              <MoodIcon mood={normalizeMood(opened.mood)} />
              <span>{normalizeMood(opened.mood)}</span>
              <span>·</span>
              <span>
                {opened.date} {opened.time}
              </span>
            </div>
            <div className="pf-text">{opened.content || '벽에 남기지 않고 하늘로 날려 보낸 마음이에요.'}</div>
            {opened.letter && (
              <>
                <div className="letter-rule" style={{ margin: '18px auto 14px' }} />
                <div style={{ fontFamily: 'var(--serif)', fontSize: 14.5, lineHeight: 2, color: '#4d382c', whiteSpace: 'pre-line' }}>
                  {opened.letter}
                </div>
                {opened.quote && (
                  <div className="letter-quote" style={{ marginTop: 16 }}>
                    <div className="q-label">오늘의 한 줄</div>
                    <div className="q-text">“{opened.quote}”</div>
                  </div>
                )}
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
