export type Mood = '지침' | '불안' | '막막함' | '서운함' | '외로움' | '그냥';

export const MOODS: Mood[] = ['지침', '불안', '막막함', '서운함', '외로움', '그냥'];

export type MoodMeta = {
  key: Mood;
  icon: 'leaf' | 'cloud' | 'fog' | 'cup' | 'moon' | 'sun';
  fg: string;
  bg: string;
  note: string;
  noteSoft: string;
  line: string;
};

export const MOOD_META: Record<Mood, MoodMeta> = {
  지침: {
    key: '지침',
    icon: 'leaf',
    fg: '#6C8A5B',
    bg: '#EFF3E3',
    note: '#FBF4DC',
    noteSoft: '#F4E9C9',
    line: '오래 애쓴 하루였네요',
  },
  불안: {
    key: '불안',
    icon: 'cloud',
    fg: '#5F7C93',
    bg: '#E9F0F5',
    note: '#F1F3EE',
    noteSoft: '#E3E9E2',
    line: '마음이 자꾸 앞서가네요',
  },
  막막함: {
    key: '막막함',
    icon: 'fog',
    fg: '#7B7099',
    bg: '#EFEBF4',
    note: '#EEEBF3',
    noteSoft: '#E2DDEC',
    line: '안개가 낀 하루였네요',
  },
  서운함: {
    key: '서운함',
    icon: 'cup',
    fg: '#A96F7C',
    bg: '#F7E9EB',
    note: '#FBE8E5',
    noteSoft: '#F3D8D4',
    line: '마음이 조금 다쳤네요',
  },
  외로움: {
    key: '외로움',
    icon: 'moon',
    fg: '#6E6E97',
    bg: '#ECEBF4',
    note: '#EFEAF2',
    noteSoft: '#E3DDEC',
    line: '혼자인 시간이 길었네요',
  },
  그냥: {
    key: '그냥',
    icon: 'sun',
    fg: '#B98A45',
    bg: '#FBF0DA',
    note: '#FDF3E0',
    noteSoft: '#F6E7CB',
    line: '이름 붙이기 어려운 마음',
  },
};

export type Post = {
  id: string;
  content: string;
  mood: Mood | string;
  ai_letter: string;
  ai_quote: string;
  hearts: number;
  is_hidden: boolean;
  client_token: string;
  created_at: string;
};

export type Comment = {
  id: string;
  post_id: string;
  content: string;
  author_label: string;
  is_admin_reply: boolean;
  is_hidden: boolean;
  created_at: string;
};

export type Letter = {
  title: string;
  greeting: string;
  reflection: string;
  empathy: string[];
  normalize: string;
  permission: string;
  care: string;
  closing: string;
  quote: string;
  mood: Mood;
  crisis: boolean;
};

export type LocalRecord = {
  id: string;
  postId: string | null;
  date: string; // YYYY-MM-DD (local)
  time: string; // HH:mm
  mood: Mood;
  content: string;
  title: string;
  letter: string; // 줄바꿈으로 합쳐진 편지 본문
  quote: string;
  posted: boolean;
  flown: boolean;
  hearts: number;
};
