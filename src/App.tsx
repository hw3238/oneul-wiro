import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header';
import { BottomNav, type Tab } from './components/BottomNav';
import { WriteScreen } from './components/WriteScreen';
import { LetterScreen } from './components/LetterScreen';
import { CardModal } from './components/CardModal';
import { WallScreen } from './components/WallScreen';
import { PostSheet } from './components/PostSheet';
import { CalendarScreen } from './components/CalendarScreen';
import { MyScreen } from './components/MyScreen';
import { BreathModal } from './components/BreathModal';
import { AdminModal } from './components/AdminModal';
import { PlaneOverlay } from './components/PlaneOverlay';
import { UpdateBanner } from './components/UpdateBanner';
import { Toast } from './components/ui';
import { api, ADMIN_LABEL } from './lib/api';
import { composeLetter, letterToText, normalizeMood } from './lib/engine';
import type { Comment, Letter, LocalRecord, Mood, Post } from './lib/types';
import { MOODS } from './lib/types';
import {
  getToken,
  loadBgm,
  loadHearts,
  loadRecords,
  markHeart,
  replaceRecords,
  saveBgm,
  saveRecord,
  timeKey,
  todayKey,
} from './lib/storage';
import { bgm, type BgmMode } from './lib/audio';
import { checkForUpdate, type UpdateInfo } from './lib/updater';
import { APP_VERSION } from './lib/version';

type CheckState = 'idle' | 'checking' | 'latest' | 'new';

const WEEK_LABEL = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

function dateText(d = new Date()): string {
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK_LABEL[d.getDay()]}`;
}

function postToRecord(p: Post): LocalRecord {
  const d = new Date(p.created_at);
  return {
    id: `remote-${p.id}`,
    postId: p.id,
    date: `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`,
    time: `${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`,
    mood: normalizeMood(p.mood),
    content: p.content,
    title: '벽에 남긴 마음',
    letter: p.ai_letter ?? '',
    quote: p.ai_quote ?? '',
    posted: true,
    flown: false,
    hearts: p.hearts,
  };
}

export default function App() {
  const [tab, setTab] = useState<Tab>('write');
  const [text, setText] = useState('');
  const [mood, setMood] = useState<string>('그냥');
  const [active, setActive] = useState<{ letter: Letter; record: LocalRecord } | null>(null);
  const [records, setRecords] = useState<LocalRecord[]>(() => loadRecords());
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [wallState, setWallState] = useState<'loading' | 'idle' | 'error'>('loading');
  const [hearts, setHearts] = useState<Record<string, number>>(() => loadHearts());
  const [admin, setAdmin] = useState<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [breath, setBreath] = useState(false);
  const [adminModal, setAdminModal] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [plane, setPlane] = useState<{ record: LocalRecord } | null>(null);
  const [bgmPrefs, setBgmPrefs] = useState(() => loadBgm());
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [updateClosed, setUpdateClosed] = useState(false);
  const [checkState, setCheckState] = useState<CheckState>('idle');
  const [latestVersion, setLatestVersion] = useState<string | undefined>(undefined);

  const toastTimer = useRef<number | undefined>(undefined);
  const bgmRef = useRef(bgmPrefs);
  bgmRef.current = bgmPrefs;

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const refreshWall = useCallback(async () => {
    setWallState((s) => (s === 'idle' ? 'idle' : 'loading'));
    try {
      const list = await api.listPosts();
      const cs = list.length ? await api.listComments(list.map((p) => p.id)) : [];
      setPosts(list);
      setComments(cs);
      setWallState('idle');
    } catch {
      setWallState('error');
    }
  }, []);

  useEffect(() => {
    void refreshWall();
    api
      .currentAdmin()
      .then((email) => setAdmin(email))
      .catch(() => setAdmin(null));
  }, [refreshWall]);

  // 앱을 켜면 조용히 새 버전을 확인한다. 실패해도 앱 사용에는 아무 영향이 없다.
  useEffect(() => {
    let alive = true;
    void checkForUpdate().then((found) => {
      if (alive && found) setUpdate(found);
    });
    return () => {
      alive = false;
    };
  }, []);

  /** 내 마음 탭의 '업데이트 확인' — 사용자가 직접 눌렀을 때만 결과를 알린다 */
  const checkUpdate = async () => {
    if (checkState === 'checking') return;
    setCheckState('checking');
    const found = await checkForUpdate();
    if (found) {
      setUpdate(found);
      setUpdateClosed(false);
      setLatestVersion(found.version);
      setCheckState('new');
      notify(`새로운 버전 v${found.version}가 준비되었어요.`);
    } else {
      setCheckState('latest');
      notify('지금이 가장 최신 버전이에요 🤍');
    }
  };

  /** 웹 배너의 '지금 적용하기' — 새로고침 한 번으로 새 배포본을 반영 */
  const applyUpdate = () => {
    if (update?.kind === 'web') {
      window.location.reload();
      return;
    }
    // APK 는 <a href="apk 주소"> 가 시스템 다운로드로 이어진다
    setUpdateClosed(true);
  };

  // 첫 사용자 제스처에서 배경음을 부드럽게 시작 (브라우저 자동재생 정책)
  useEffect(() => {
    const start = () => {
      const prefs = bgmRef.current;
      if (prefs.on) void bgm.enable(prefs.mode);
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
    window.addEventListener('pointerdown', start);
    window.addEventListener('keydown', start);
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
  }, []);

  useEffect(() => {
    saveBgm(bgmPrefs);
  }, [bgmPrefs]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab]);

  const toggleBgm = () => {
    const next = { ...bgmPrefs, on: !bgmPrefs.on };
    setBgmPrefs(next);
    if (next.on) void bgm.enable(next.mode);
    else void bgm.disable();
  };

  const changeBgmMode = (mode: BgmMode) => {
    setBgmPrefs((p) => ({ ...p, mode }));
    if (bgmPrefs.on) void bgm.setMode(mode);
    else void bgm.enable(mode);
  };

  const syncMyPosts = useCallback(async () => {
    try {
      const remote = await api.myPosts(getToken());
      if (!remote.length) return;
      setRecords((prev) => {
        const known = new Set(prev.map((r) => r.postId).filter(Boolean) as string[]);
        const add = remote.filter((p) => !known.has(p.id)).map(postToRecord);
        const next = [...prev, ...add].sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1));
        if (add.length) replaceRecords(next);
        return add.length ? next : prev;
      });
    } catch {
      /* 서버에 닿지 않아도 로컬 기록으로 동작한다 */
    }
  }, []);

  const changeTab = (t: Tab) => {
    setActive(null);
    setTab(t);
    if (t === 'wall') void refreshWall();
    if (t === 'calendar') void syncMyPosts();
  };

  const submit = () => {
    const content = text.trim();
    if (!content) return;
    const letter = composeLetter(content, mood);
    const now = new Date();
    const record: LocalRecord = {
      id: `local-${now.getTime()}`,
      postId: null,
      date: todayKey(now),
      time: timeKey(now),
      mood: normalizeMood(mood),
      content,
      title: letter.title,
      letter: letterToText(letter),
      quote: letter.quote,
      posted: false,
      flown: false,
      hearts: 0,
    };
    setRecords(saveRecord(record));
    setActive({ letter, record });
    setCardOpen(false);
  };

  const postToWall = async () => {
    if (!active || busy) return;
    setBusy(true);
    try {
      const created = await api.createPost({
        content: active.record.content,
        mood: active.letter.mood,
        letter: active.record.letter,
        quote: active.letter.quote,
        clientToken: getToken(),
      });
      const updated: LocalRecord = { ...active.record, postId: created.id, posted: true };
      setRecords(saveRecord(updated));
      setActive({ ...active, record: updated });
      notify('벽에 남겼어요. 누군가의 하루에 작은 위로가 되길 바라요 🤍');
      void refreshWall();
    } catch (err) {
      notify(err instanceof Error ? err.message : '벽에 남기지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  const flyAway = () => {
    const now = new Date();
    const base = active?.record;
    const record: LocalRecord = base
      ? { ...base, content: '', letter: '', quote: '', posted: false, flown: true }
      : {
          id: `local-${now.getTime()}`,
          postId: null,
          date: todayKey(now),
          time: timeKey(now),
          mood: normalizeMood(mood),
          content: '',
          title: '하늘로 날려 보낸 마음',
          letter: '',
          quote: '',
          posted: false,
          flown: true,
          hearts: 0,
        };
    setRecords(saveRecord(record));
    setPlane({ record });
    setActive(null);
    setCardOpen(false);
    setText('');
  };

  const finishPlane = () => {
    setPlane(null);
    setTab('write');
    notify('마음을 날려 보냈어요. 오늘 하루도 수고했어요 🍃');
  };

  const heartPost = async (post: Post) => {
    if (hearts[post.id]) return;
    try {
      const n = await api.heart(post.id);
      setHearts(markHeart(post.id, n));
      setPosts((ps) => ps.map((p) => (p.id === post.id ? { ...p, hearts: n } : p)));
    } catch {
      notify('토닥 마음을 전하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
  };

  const sendComment = async (postId: string, content: string, adminReply: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      await api.addComment({
        postId,
        content,
        authorLabel: adminReply ? ADMIN_LABEL : '따뜻한 이웃',
        adminReply,
      });
      await refreshWall();
      notify(adminReply ? '공식 답글을 남겼어요 🤍' : '토닥토닥, 따뜻한 마음을 전했어요 🤍');
    } catch (err) {
      notify(err instanceof Error ? err.message : '댓글을 남기지 못했어요.');
    } finally {
      setBusy(false);
    }
  };

  const hidePost = async (post: Post, hidden: boolean) => {
    setBusy(true);
    try {
      await api.setPostHidden(post.id, hidden);
      setPosts((ps) => ps.map((p) => (p.id === post.id ? { ...p, is_hidden: hidden } : p)));
      notify(hidden ? '글을 숨김 처리했어요.' : '글을 다시 보이게 했어요.');
    } catch (err) {
      notify(err instanceof Error ? err.message : '처리하지 못했어요.');
    } finally {
      setBusy(false);
    }
  };

  const hideComment = async (id: string, hidden: boolean) => {
    setBusy(true);
    try {
      await api.setCommentHidden(id, hidden);
      setComments((cs) => cs.map((c) => (c.id === id ? { ...c, is_hidden: hidden } : c)));
      notify(hidden ? '댓글을 숨김 처리했어요.' : '댓글을 다시 보이게 했어요.');
    } catch (err) {
      notify(err instanceof Error ? err.message : '처리하지 못했어요.');
    } finally {
      setBusy(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    const who = await api.signInAdmin(email, password);
    setAdmin(who);
    notify('관리자로 로그인했어요. 숨김 처리와 공식 답글을 쓸 수 있어요.');
    void refreshWall();
  };

  const signOut = async () => {
    await api.signOutAdmin();
    setAdmin(null);
    notify('관리자 로그아웃했어요.');
    void refreshWall();
  };

  const selectedPost = useMemo(() => posts.find((p) => p.id === selectedPostId) ?? null, [posts, selectedPostId]);
  const selectedComments = useMemo(
    () => (selectedPost ? comments.filter((c) => c.post_id === selectedPost.id) : []),
    [comments, selectedPost],
  );

  const topMood = useMemo<Mood | null>(() => {
    if (!records.length) return null;
    let best: Mood | null = null;
    let bestN = 0;
    MOODS.forEach((m) => {
      const n = records.filter((r) => normalizeMood(r.mood) === m).length;
      if (n > bestN) {
        bestN = n;
        best = m;
      }
    });
    return best;
  }, [records]);

  const postedCount = records.filter((r) => r.posted).length;

  return (
    <>
      <div className="sunbeam" aria-hidden />
      <div className="leaf-glow" aria-hidden />
      <div className="leaf-glow two" aria-hidden />

      <div className="shell">
        <Header
          bgmOn={bgmPrefs.on}
          bgmMode={bgmPrefs.mode}
          onToggleBgm={toggleBgm}
          onMode={changeBgmMode}
          onBrand={() => changeTab('write')}
        />

        {update && !updateClosed && (
          <UpdateBanner info={update} onApply={applyUpdate} onClose={() => setUpdateClosed(true)} />
        )}

        <main>
          {active ? (
            <LetterScreen
              letter={active.letter}
              dateText={dateText(new Date(`${active.record.date}T${active.record.time}:00`))}
              posted={active.record.posted}
              busy={busy}
              onBack={() => setActive(null)}
              onCard={() => setCardOpen(true)}
              onPost={() => void postToWall()}
              onFly={flyAway}
              onWall={() => changeTab('wall')}
            />
          ) : tab === 'write' ? (
            <WriteScreen
              text={text}
              onText={setText}
              mood={mood}
              onMood={setMood}
              onSubmit={submit}
              onFly={flyAway}
              onBreath={() => setBreath(true)}
              onWall={() => changeTab('wall')}
              busy={busy}
            />
          ) : tab === 'wall' ? (
            <WallScreen
              posts={posts}
              comments={comments}
              hearts={hearts}
              state={wallState}
              admin={Boolean(admin)}
              onOpen={(p) => setSelectedPostId(p.id)}
              onHeart={(p) => void heartPost(p)}
              onWrite={() => changeTab('write')}
              onRetry={() => void refreshWall()}
            />
          ) : tab === 'calendar' ? (
            <CalendarScreen records={records} onWrite={() => changeTab('write')} />
          ) : (
            <MyScreen
              totalRecords={records.length}
              postedCount={postedCount}
              wallCount={posts.filter((p) => !p.is_hidden).length}
              topMood={topMood}
              bgmOn={bgmPrefs.on}
              bgmMode={bgmPrefs.mode}
              onBgmToggle={toggleBgm}
              onBgmMode={changeBgmMode}
              onCalendar={() => changeTab('calendar')}
              onWall={() => changeTab('wall')}
              version={APP_VERSION}
              checkState={checkState}
              latestVersion={latestVersion}
              onCheckUpdate={() => void checkUpdate()}
              admin={admin}
              onAdminOpen={() => setAdminModal(true)}
              onAdminLogout={() => void signOut()}
            />
          )}
        </main>

        <BottomNav tab={active ? 'write' : tab} onTab={changeTab} />
      </div>

      {selectedPost && (
        <PostSheet
          post={selectedPost}
          comments={selectedComments}
          admin={Boolean(admin)}
          hearted={Boolean(hearts[selectedPost.id])}
          busy={busy}
          onClose={() => setSelectedPostId(null)}
          onHeart={() => void heartPost(selectedPost)}
          onComment={(content, adminReply) => void sendComment(selectedPost.id, content, adminReply)}
          onHidePost={(hidden) => void hidePost(selectedPost, hidden)}
          onHideComment={(id, hidden) => void hideComment(id, hidden)}
        />
      )}

      {cardOpen && active && (
        <CardModal
          letter={active.letter}
          dateText={dateText(new Date(`${active.record.date}T${active.record.time}:00`))}
          onClose={() => setCardOpen(false)}
          notify={notify}
        />
      )}

      {breath && <BreathModal onClose={() => setBreath(false)} onDone={() => notify('1분 동안 참 잘했어요 🤍')} />}

      {adminModal && (
        <AdminModal
          onClose={() => setAdminModal(false)}
          onSubmit={async (email, password) => {
            await signIn(email, password);
          }}
        />
      )}

      {plane && <PlaneOverlay onDone={finishPlane} />}

      <Toast message={toast} />
    </>
  );
}
