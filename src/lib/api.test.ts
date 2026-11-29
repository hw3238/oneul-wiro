import { beforeEach, describe, expect, it } from 'vitest';
import { StubApi } from './stub';
import { WiroError } from './api-types';
import { ADMIN_EMAIL, ADMIN_LABEL, STUB_ADMIN_PASSWORD } from './config';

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
}

(globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();

describe('스텁 API (테스트 모드)', () => {
  beforeEach(() => localStorage.clear());

  it('기본 벽에는 따뜻한 샘플 글이 있다', async () => {
    const api = new StubApi();
    const posts = await api.listPosts();
    expect(posts.length).toBeGreaterThanOrEqual(6);
    expect(posts.every((p) => p.content.length > 3)).toBe(true);
  });

  it('글을 남기면 벽 맨 앞에 붙는다', async () => {
    const api = new StubApi();
    const created = await api.createPost({
      content: '오늘도 수고했어요',
      mood: '지침',
      letter: '편지',
      quote: '한 줄',
      clientToken: 'tok-1',
    });
    const posts = await api.listPosts();
    expect(posts[0].id).toBe(created.id);
    expect((await api.myPosts('tok-1')).map((p) => p.id)).toContain(created.id);
  });

  it('토닥 하트가 1씩 올라간다', async () => {
    const api = new StubApi();
    const before = (await api.listPosts())[0];
    const n1 = await api.heart(before.id);
    const n2 = await api.heart(before.id);
    expect(n1).toBe(before.hearts + 1);
    expect(n2).toBe(before.hearts + 2);
  });

  it('따뜻한 답글을 남긴다', async () => {
    const api = new StubApi();
    const post = (await api.listPosts())[0];
    await api.addComment({ postId: post.id, content: '토닥토닥', authorLabel: '따뜻한 이웃' });
    const comments = await api.listComments([post.id]);
    expect(comments.some((c) => c.content === '토닥토닥')).toBe(true);
  });

  it('관리자만 숨김·공식 답글을 쓸 수 있다', async () => {
    const api = new StubApi();
    const post = (await api.listPosts())[0];

    await expect(api.setPostHidden(post.id, true)).rejects.toBeInstanceOf(WiroError);
    await expect(api.signInAdmin(ADMIN_EMAIL, 'wrong')).rejects.toBeInstanceOf(WiroError);
    await expect(api.signInAdmin('someone@example.com', STUB_ADMIN_PASSWORD)).rejects.toBeInstanceOf(WiroError);

    const who = await api.signInAdmin(ADMIN_EMAIL, STUB_ADMIN_PASSWORD);
    expect(who).toBe(ADMIN_EMAIL);
    expect(await api.currentAdmin()).toBe(ADMIN_EMAIL);

    await api.setPostHidden(post.id, true);
    const asAdmin = await api.listPosts();
    expect(asAdmin.find((p) => p.id === post.id)?.is_hidden).toBe(true);

    const reply = await api.addComment({
      postId: post.id,
      content: '괜찮아요',
      authorLabel: ADMIN_LABEL,
      adminReply: true,
    });
    expect(reply.is_admin_reply).toBe(true);

    await api.setCommentHidden(reply.id, true);
    const comments = await api.listComments([post.id]);
    expect(comments.find((c) => c.id === reply.id)?.is_hidden).toBe(true);

    await api.setPostHidden(post.id, false);
    await api.setCommentHidden(reply.id, false);
    await api.signOutAdmin();
    expect(await api.currentAdmin()).toBeNull();
  });

  it('일반 사용자에게는 숨김 글이 보이지 않는다', async () => {
    const api = new StubApi();
    const post = (await api.listPosts())[0];
    await api.signInAdmin(ADMIN_EMAIL, STUB_ADMIN_PASSWORD);
    await api.setPostHidden(post.id, true);
    await api.signOutAdmin();
    const visible = await api.listPosts();
    expect(visible.some((p) => p.id === post.id)).toBe(false);
  });
});
