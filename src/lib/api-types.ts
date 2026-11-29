import type { Comment, Post } from './types';

export type NewPost = { content: string; mood: string; letter: string; quote: string; clientToken: string };

export interface WiroApi {
  mode: 'supabase' | 'stub';
  listPosts(): Promise<Post[]>;
  listComments(postIds: string[]): Promise<Comment[]>;
  createPost(input: NewPost): Promise<Post>;
  heart(postId: string): Promise<number>;
  addComment(input: { postId: string; content: string; authorLabel: string; adminReply?: boolean }): Promise<Comment>;
  myPosts(clientToken: string): Promise<Post[]>;
  currentAdmin(): Promise<string | null>;
  signInAdmin(email: string, password: string): Promise<string>;
  signOutAdmin(): Promise<void>;
  setPostHidden(postId: string, hidden: boolean): Promise<void>;
  setCommentHidden(commentId: string, hidden: boolean): Promise<void>;
}

export class WiroError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WiroError';
  }
}

export function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return '이메일 또는 비밀번호가 맞지 않아요.';
  if (m.includes('email not confirmed')) return '이메일 인증이 아직 완료되지 않았어요.';
  if (m.includes('rate limit') || m.includes('too many')) return '잠시 후에 다시 시도해 주세요.';
  if (m.includes('failed to fetch') || m.includes('network')) return '인터넷 연결을 확인해 주세요.';
  if (m.includes('row-level security') || m.includes('permission denied')) return '권한이 없어 처리하지 못했어요.';
  return '잠시 문제가 생겼어요. 조금 뒤에 다시 시도해 주세요.';
}
