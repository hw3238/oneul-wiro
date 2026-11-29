import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Comment, Post } from './types';
import { ADMIN_EMAIL, SUPABASE_KEY, SUPABASE_URL } from './config';
import { friendly, WiroError, type NewPost, type WiroApi } from './api-types';
import { StubApi } from './stub';

export { ADMIN_EMAIL, ADMIN_LABEL, STUB_ADMIN_PASSWORD } from './config';
export { WiroError } from './api-types';
export type { WiroApi, NewPost } from './api-types';

/** 실제 Supabase 구현 */
class SupabaseApi implements WiroApi {
  mode = 'supabase' as const;
  private client: SupabaseClient;

  constructor() {
    this.client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'wiro-auth' },
    });
  }

  async listPosts(): Promise<Post[]> {
    const { data, error } = await this.client
      .from('wiro_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(80);
    if (error) throw new WiroError(friendly(error.message));
    return (data ?? []) as Post[];
  }

  async listComments(postIds: string[]): Promise<Comment[]> {
    if (!postIds.length) return [];
    const { data, error } = await this.client
      .from('wiro_comments')
      .select('*')
      .in('post_id', postIds)
      .order('created_at', { ascending: true })
      .limit(600);
    if (error) throw new WiroError(friendly(error.message));
    return (data ?? []) as Comment[];
  }

  async createPost(input: NewPost): Promise<Post> {
    const { data, error } = await this.client
      .from('wiro_posts')
      .insert({
        content: input.content,
        mood: input.mood,
        ai_letter: input.letter,
        ai_quote: input.quote,
        client_token: input.clientToken,
      })
      .select()
      .single();
    if (error) throw new WiroError(friendly(error.message));
    return data as Post;
  }

  async heart(postId: string): Promise<number> {
    const { data, error } = await this.client.rpc('increment_wiro_heart', { p_post_id: postId });
    if (error) throw new WiroError(friendly(error.message));
    return Number(data ?? 0);
  }

  async addComment(input: { postId: string; content: string; authorLabel: string; adminReply?: boolean }): Promise<Comment> {
    const { data, error } = await this.client
      .from('wiro_comments')
      .insert({
        post_id: input.postId,
        content: input.content,
        author_label: input.authorLabel,
        is_admin_reply: Boolean(input.adminReply),
      })
      .select()
      .single();
    if (error) throw new WiroError(friendly(error.message));
    return data as Comment;
  }

  async myPosts(clientToken: string): Promise<Post[]> {
    const { data, error } = await this.client
      .from('wiro_posts')
      .select('*')
      .eq('client_token', clientToken)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw new WiroError(friendly(error.message));
    return (data ?? []) as Post[];
  }

  async currentAdmin(): Promise<string | null> {
    const { data } = await this.client.auth.getSession();
    const email = data.session?.user?.email ?? null;
    return email === ADMIN_EMAIL ? email : null;
  }

  async signInAdmin(email: string, password: string): Promise<string> {
    const { data, error } = await this.client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new WiroError(friendly(error.message));
    const got = data.user?.email ?? '';
    if (got !== ADMIN_EMAIL) {
      await this.client.auth.signOut();
      throw new WiroError('관리자 계정만 사용할 수 있어요.');
    }
    return got;
  }

  async signOutAdmin(): Promise<void> {
    await this.client.auth.signOut();
  }

  async setPostHidden(postId: string, hidden: boolean): Promise<void> {
    const { error } = await this.client.from('wiro_posts').update({ is_hidden: hidden }).eq('id', postId);
    if (error) throw new WiroError(friendly(error.message));
  }

  async setCommentHidden(commentId: string, hidden: boolean): Promise<void> {
    const { error } = await this.client.from('wiro_comments').update({ is_hidden: hidden }).eq('id', commentId);
    if (error) throw new WiroError(friendly(error.message));
  }
}

const declared = typeof __DATA_MODE__ !== 'undefined' ? __DATA_MODE__ : 'supabase';

export const api: WiroApi = declared === 'stub' ? new StubApi() : new SupabaseApi();

export function resetStubForTests() {
  try {
    localStorage.removeItem('wiro:stub:db');
  } catch {
    /* noop */
  }
}
