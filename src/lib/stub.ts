import type { Comment, Post } from './types';
import { ADMIN_EMAIL, ADMIN_LABEL, STUB_ADMIN_PASSWORD } from './config';
import { WiroError, type NewPost, type WiroApi } from './api-types';

type StubDb = { posts: Post[]; comments: Comment[]; admin: boolean };

const STUB_KEY = 'wiro:stub:db';

function nowIso(offsetMinutes = 0): string {
  return new Date(Date.now() - offsetMinutes * 60_000).toISOString();
}

function seed(): StubDb {
  const posts: Post[] = [
    {
      id: 'seed-1',
      content: '오늘 하루도 수고 많았어요. 내일은 조금 더 가벼워지길 바라요.',
      mood: '지침',
      ai_letter: '',
      ai_quote: '버티는 것도 나아가는 것 중 하나야.',
      hearts: 1245,
      is_hidden: false,
      client_token: 'seed',
      created_at: nowIso(120),
    },
    {
      id: 'seed-2',
      content: '괜찮지 않아도 괜찮아. 지금의 너도, 충분히 사랑스러워.',
      mood: '그냥',
      ai_letter: '',
      ai_quote: '오늘의 당신에게, 잘했다고 말해주자.',
      hearts: 1872,
      is_hidden: false,
      client_token: 'seed',
      created_at: nowIso(600),
    },
    {
      id: 'seed-3',
      content: '힘든 날이 길어도, 결국 넌 너답게 빛날 거야.',
      mood: '막막함',
      ai_letter: '',
      ai_quote: '한 걸음은 작아 보여도, 서 있던 자리에서는 아주 먼 곳이야.',
      hearts: 2305,
      is_hidden: false,
      client_token: 'seed',
      created_at: nowIso(1500),
    },
    {
      id: 'seed-4',
      content: '친구에게 서운한 일이 있었는데 말을 못 했어요. 계속 마음에 걸리네요.',
      mood: '서운함',
      ai_letter: '',
      ai_quote: '이해하지 않아도 괜찮아.',
      hearts: 12,
      is_hidden: false,
      client_token: 'seed',
      created_at: nowIso(2600),
    },
    {
      id: 'seed-5',
      content: '내일 면접인데 자꾸만 최악의 상황이 떠올라요. 잠이 안 와요.',
      mood: '불안',
      ai_letter: '',
      ai_quote: '모르는 채로도 충분히 잘 살아갈 수 있어.',
      hearts: 38,
      is_hidden: false,
      client_token: 'seed',
      created_at: nowIso(3200),
    },
    {
      id: 'seed-6',
      content: '요즘 아무도 나를 모르는 것 같아요. 다들 자기 삶에 바쁘니까요.',
      mood: '외로움',
      ai_letter: '',
      ai_quote: '외로움은 따뜻함을 아는 사람만 느끼는 감정이야.',
      hearts: 74,
      is_hidden: false,
      client_token: 'seed',
      created_at: nowIso(4300),
    },
  ];
  const comments: Comment[] = [
    {
      id: 'seed-c1',
      post_id: 'seed-1',
      content: '오늘 하루도 정말 고생 많으셨어요. 따뜻한 물 한 잔 하세요 🤍',
      author_label: '따뜻한 이웃',
      is_admin_reply: false,
      is_hidden: false,
      created_at: nowIso(100),
    },
    {
      id: 'seed-c2',
      post_id: 'seed-4',
      content: '말 못 한 마음이 제일 오래 남죠. 여기서는 다 꺼내도 괜찮아요.',
      author_label: ADMIN_LABEL,
      is_admin_reply: true,
      is_hidden: false,
      created_at: nowIso(2500),
    },
  ];
  return { posts, comments, admin: false };
}

function loadDb(): StubDb {
  try {
    const raw = localStorage.getItem(STUB_KEY);
    if (raw) return JSON.parse(raw) as StubDb;
  } catch {
    /* noop */
  }
  const fresh = seed();
  saveDb(fresh);
  return fresh;
}

function saveDb(db: StubDb) {
  try {
    localStorage.setItem(STUB_KEY, JSON.stringify(db));
  } catch {
    /* noop */
  }
}

const wait = (ms = 90) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class StubApi implements WiroApi {
  mode = 'stub' as const;

  async listPosts(): Promise<Post[]> {
    await wait();
    const db = loadDb();
    return [...db.posts]
      .filter((p) => !p.is_hidden || db.admin)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }

  async listComments(postIds: string[]): Promise<Comment[]> {
    await wait(40);
    const db = loadDb();
    return db.comments
      .filter((c) => postIds.includes(c.post_id))
      .filter((c) => !c.is_hidden || db.admin)
      .sort((a, b) => (a.created_at > b.created_at ? 1 : -1));
  }

  async createPost(input: NewPost): Promise<Post> {
    await wait();
    const db = loadDb();
    const post: Post = {
      id: `stub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      content: input.content,
      mood: input.mood,
      ai_letter: input.letter,
      ai_quote: input.quote,
      hearts: 0,
      is_hidden: false,
      client_token: input.clientToken,
      created_at: new Date().toISOString(),
    };
    db.posts.unshift(post);
    saveDb(db);
    return post;
  }

  async heart(postId: string): Promise<number> {
    await wait(40);
    const db = loadDb();
    const post = db.posts.find((p) => p.id === postId);
    if (!post) throw new WiroError('글을 찾을 수 없어요.');
    post.hearts += 1;
    saveDb(db);
    return post.hearts;
  }

  async addComment(input: { postId: string; content: string; authorLabel: string; adminReply?: boolean }): Promise<Comment> {
    await wait();
    const db = loadDb();
    if (input.adminReply && !db.admin) throw new WiroError('관리자만 공식 답글을 쓸 수 있어요.');
    const comment: Comment = {
      id: `stub-c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      post_id: input.postId,
      content: input.content,
      author_label: input.authorLabel,
      is_admin_reply: Boolean(input.adminReply),
      is_hidden: false,
      created_at: new Date().toISOString(),
    };
    db.comments.push(comment);
    saveDb(db);
    return comment;
  }

  async myPosts(clientToken: string): Promise<Post[]> {
    await wait(40);
    const db = loadDb();
    return db.posts.filter((p) => p.client_token === clientToken);
  }

  async currentAdmin(): Promise<string | null> {
    const db = loadDb();
    return db.admin ? ADMIN_EMAIL : null;
  }

  async signInAdmin(email: string, password: string): Promise<string> {
    await wait(200);
    const db = loadDb();
    if (email.trim().toLowerCase() !== ADMIN_EMAIL) throw new WiroError('관리자 계정만 사용할 수 있어요.');
    if (password !== STUB_ADMIN_PASSWORD) throw new WiroError('이메일 또는 비밀번호가 맞지 않아요.');
    db.admin = true;
    saveDb(db);
    return ADMIN_EMAIL;
  }

  async signOutAdmin(): Promise<void> {
    const db = loadDb();
    db.admin = false;
    saveDb(db);
  }

  async setPostHidden(postId: string, hidden: boolean): Promise<void> {
    await wait(60);
    const db = loadDb();
    if (!db.admin) throw new WiroError('관리자만 사용할 수 있어요.');
    const post = db.posts.find((p) => p.id === postId);
    if (post) post.is_hidden = hidden;
    saveDb(db);
  }

  async setCommentHidden(commentId: string, hidden: boolean): Promise<void> {
    await wait(60);
    const db = loadDb();
    if (!db.admin) throw new WiroError('관리자만 사용할 수 있어요.');
    const c = db.comments.find((x) => x.id === commentId);
    if (c) c.is_hidden = hidden;
    saveDb(db);
  }
}
