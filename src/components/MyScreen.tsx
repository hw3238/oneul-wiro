import { useState } from 'react';
import type { BgmMode } from '../lib/audio';
import { BGM_LABEL } from '../lib/audio';
import { ADMIN_LABEL } from '../lib/api';
import { CalendarIcon, ChevronRight, Heart, Lock, Music, Pen, Person, Sparkle, Threads, WallIcon } from './Icons';
import { MoodIcon } from './ui';
import type { Mood } from '../lib/types';

export type UpdateCheckState = 'idle' | 'checking' | 'latest' | 'new';

export function MyScreen({
  totalRecords,
  postedCount,
  wallCount,
  topMood,
  bgmOn,
  bgmMode,
  onBgmToggle,
  onBgmMode,
  onCalendar,
  onWall,
  version,
  checkState,
  latestVersion,
  onCheckUpdate,
  admin,
  onAdminOpen,
  onAdminLogout,
}: {
  totalRecords: number;
  postedCount: number;
  wallCount: number;
  topMood: Mood | null;
  bgmOn: boolean;
  bgmMode: BgmMode;
  onBgmToggle: () => void;
  onBgmMode: (m: BgmMode) => void;
  onCalendar: () => void;
  onWall: () => void;
  version: string;
  checkState: UpdateCheckState;
  latestVersion?: string;
  onCheckUpdate: () => void;
  admin: string | null;
  onAdminOpen: () => void;
  onAdminLogout: () => void;
}) {
  const [bgmOpen, setBgmOpen] = useState(false);

  return (
    <div className="screen">
      <div className="profile-card">
        <span className="avatar">
          <Heart filled />
        </span>
        <div>
          <h3>오늘도 버텨낸 당신</h3>
          <p>
            지금까지 {totalRecords}개의 마음을 남겼어요.
            <br />
            벽에는 {postedCount}개의 마음이 붙어 있어요.
          </p>
        </div>
      </div>

      <div className="stat-row">
        <div className="stat">
          <div className="n">{totalRecords}</div>
          <div className="k">내 기록</div>
        </div>
        <div className="stat">
          <div className="n">{wallCount}</div>
          <div className="k">벽의 마음</div>
        </div>
        <div className="stat">
          <div className="n" style={{ fontSize: 16, paddingTop: 4 }}>
            {topMood ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <MoodIcon mood={topMood} />
                {topMood}
              </span>
            ) : (
              '—'
            )}
          </div>
          <div className="k">자주 머문 마음</div>
        </div>
      </div>

      <div className="section-title">마음 챙기기</div>
      <div className="setting-card">
        <button type="button" className="setting-row" onClick={onCalendar} data-testid="my-calendar">
          <span className="sr-left">
            <CalendarIcon />
            <span>
              내 마음 달력
              <span className="sr-sub">기분 색으로 보는 한 달</span>
            </span>
          </span>
          <ChevronRight className="chev" />
        </button>
        <button type="button" className="setting-row" onClick={onWall} data-testid="my-wall">
          <span className="sr-left">
            <WallIcon />
            <span>
              오늘의 벽
              <span className="sr-sub">다른 사람들의 하루를 읽어요</span>
            </span>
          </span>
          <ChevronRight className="chev" />
        </button>
        <a className="setting-row" href="https://www.threads.net/@oneul_wiro" target="_blank" rel="noreferrer">
          <span className="sr-left">
            <Threads />
            <span>
              스레드 @oneul_wiro
              <span className="sr-sub">매일 한 줄의 위로를 만나요</span>
            </span>
          </span>
          <ChevronRight className="chev" />
        </a>
      </div>

      <div className="section-title">배경음</div>
      <div className="setting-card">
        <button type="button" className="setting-row" onClick={onBgmToggle} data-testid="my-bgm-toggle">
          <span className="sr-left">
            <Music />
            <span>
              배경음 {bgmOn ? '켜짐' : '꺼짐'}
              <span className="sr-sub">잔잔한 소리로 마음을 가라앉혀요</span>
            </span>
          </span>
          <span className={`switch${bgmOn ? ' on' : ''}`} aria-hidden />
        </button>
        <button type="button" className="setting-row" onClick={() => setBgmOpen((v) => !v)} aria-expanded={bgmOpen}>
          <span className="sr-left">
            <Sparkle />
            <span>
              소리 고르기
              <span className="sr-sub">{BGM_LABEL[bgmMode]}</span>
            </span>
          </span>
          <ChevronRight className="chev" />
        </button>
        {bgmOpen &&
          (['piano', 'rain', 'fire'] as BgmMode[]).map((m) => (
            <button
              key={m}
              type="button"
              className="setting-row"
              onClick={() => onBgmMode(m)}
              style={{ paddingLeft: 42, fontSize: 12.5, color: bgmMode === m ? '#a3603f' : 'var(--ink-soft)' }}
            >
              {BGM_LABEL[m]}
              {bgmMode === m && <span style={{ marginLeft: 'auto', fontSize: 10.5 }}>선택됨</span>}
            </button>
          ))}
      </div>

      <div className="section-title">앱 정보</div>
      <div className="setting-card">
        <div className="setting-row">
          <span className="sr-left">
            <Pen />
            <span>
              오늘의 위로 벽
              <span className="sr-sub">힐링 웹앱 · Android</span>
            </span>
          </span>
          <span className="version-badge" data-testid="app-version">
            v{version}
          </span>
        </div>
        <button
          type="button"
          className="setting-row"
          onClick={onCheckUpdate}
          disabled={checkState === 'checking'}
          data-testid="check-update"
        >
          <span className="sr-left">
            <Sparkle />
            <span>
              업데이트 확인
              <span className="sr-sub" data-testid="check-update-state">
                {checkState === 'checking'
                  ? '새 버전을 살펴보는 중이에요…'
                  : checkState === 'latest'
                    ? '지금이 가장 최신 버전이에요'
                    : checkState === 'new'
                      ? `새로운 버전 v${latestVersion ?? ''}가 준비되었어요`
                      : '새 버전이 있는지 살펴봐요'}
              </span>
            </span>
          </span>
          <span className="version-check-btn" aria-hidden>
            {checkState === 'checking' ? '확인 중' : '확인'}
          </span>
        </button>
        <div className="setting-row">
          <span className="sr-left">
            <Person />
            <span>
              익명으로 이용해요
              <span className="sr-sub">회원가입 없이 바로 마음을 남길 수 있어요</span>
            </span>
          </span>
        </div>
      </div>

      {admin ? (
        <div className="admin-banner" data-testid="admin-banner">
          <Lock />
          <span className="grow">
            관리자로 로그인했어요
            <br />
            <span style={{ fontSize: 10.5, color: 'var(--ink-faint)' }}>{admin} · {ADMIN_LABEL}</span>
          </span>
          <button type="button" onClick={onAdminLogout} data-testid="admin-logout">
            로그아웃
          </button>
        </div>
      ) : (
        <div className="admin-entry">
          <button type="button" onClick={onAdminOpen} data-testid="open-admin">
            <Lock className="admin-lock" />
            관리자
          </button>
        </div>
      )}
    </div>
  );
}
