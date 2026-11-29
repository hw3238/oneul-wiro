import { describe, expect, it } from 'vitest';
import {
  composeLetter,
  detectTopics,
  hash,
  isCrisis,
  letterParagraphs,
  letterToText,
  normalizeMood,
  pickFragment,
  timeGreeting,
} from './engine';
import { MOODS } from './types';

const sample = '오늘 회사에서 실수했는데 아무도 뭐라 하지 않았지만 하루 종일 마음이 무거웠어요. 퇴근길에 혼자 걷는데 갑자기 눈물이 날 것 같았어요.';

describe('위로 엔진', () => {
  it('여섯 감정 모두 완성된 편지를 만든다', () => {
    MOODS.forEach((mood) => {
      const letter = composeLetter(sample, mood, new Date('2026-11-29T21:10:00+09:00'));
      expect(letter.mood).toBe(mood);
      expect(letter.title.length).toBeGreaterThan(3);
      expect(letter.greeting.length).toBeGreaterThan(5);
      expect(letter.reflection).toContain('퇴근길');
      expect(letter.empathy.length).toBeGreaterThanOrEqual(2);
      expect(letter.normalize.length).toBeGreaterThan(10);
      expect(letter.permission.length).toBeGreaterThan(10);
      expect(letter.care.length).toBeGreaterThan(10);
      expect(letter.closing.length).toBeGreaterThan(10);
      expect(letter.quote.length).toBeGreaterThan(5);
    });
  });

  it('같은 글·같은 감정에는 같은 편지가 나온다', () => {
    const a = composeLetter(sample, '지침', new Date('2026-11-29T21:10:00+09:00'));
    const b = composeLetter(sample, '지침', new Date('2026-11-29T21:10:00+09:00'));
    expect(a).toEqual(b);
  });

  it('다른 글에는 다른 편지가 나온다', () => {
    const texts = [
      '시험을 망쳤어요. 공부한 만큼 안 나왔어요.',
      '남자친구랑 헤어졌어요. 계속 눈물이 나요.',
      '엄마한테 서운한 말을 들었어요.',
      '알바비가 안 들어와서 생활비가 막막해요.',
      '그냥 아무 이유 없이 슬퍼요.',
    ];
    const letters = texts.map((t) => letterToText(composeLetter(t, '그냥', new Date('2026-11-29T09:00:00+09:00'))));
    expect(new Set(letters).size).toBeGreaterThanOrEqual(4);
  });

  it('본문 문장을 그대로 인용한다', () => {
    const letter = composeLetter('친구에게 서운한 일이 있었는데 말을 못 했어요.', '서운함', new Date('2026-11-29T12:00:00+09:00'));
    expect(letter.reflection).toContain('서운한 일이 있었는데');
  });

  it('긴 글은 잘라서 인용한다', () => {
    const long = '아주 긴 이야기를 적어보려고 합니다 마지막까지 이어지는 한 문장이에요 정말로 길게 길게';
    const frag = pickFragment(long, 30);
    expect(frag.startsWith('…')).toBe(true);
    expect(frag.length).toBeLessThanOrEqual(31);
    expect(pickFragment('짧은 문장이에요.', 30)).toBe('짧은 문장이에요.');
  });

  it('주제를 감지한다', () => {
    expect(detectTopics('회사에서 야근했어요')).toContain('일');
    expect(detectTopics('내일 시험이라 공부해야 해요')).toContain('공부');
    expect(detectTopics('전역이 언제인지 모르겠어요 군대')).toContain('군대');
    expect(detectTopics('그냥 평범한 하루')).toHaveLength(0);
  });

  it('위험 신호를 감지하고 안내 문단을 넣는다', () => {
    expect(isCrisis('요즘 죽고 싶다는 생각이 들어요')).toBe(true);
    expect(isCrisis(sample)).toBe(false);
    const letter = composeLetter('요즘 죽고 싶다는 생각이 들어요', '불안', new Date());
    expect(letter.crisis).toBe(true);
    expect(letterParagraphs(letter).some((p) => p.includes('109'))).toBe(true);
  });

  it('잘못된 감정 값은 그냥으로 정규화한다', () => {
    expect(normalizeMood('우울')).toBe('그냥');
    expect(normalizeMood(null)).toBe('그냥');
    expect(normalizeMood('불안')).toBe('불안');
  });

  it('시간대에 맞는 인사를 고른다', () => {
    const morning = timeGreeting(new Date('2026-11-29T08:00:00+09:00'));
    const night = timeGreeting(new Date('2026-11-29T23:00:00+09:00'));
    const dawn = timeGreeting(new Date('2026-11-29T03:00:00+09:00'));
    expect(morning).not.toBe(night);
    expect(dawn).toContain('새벽');
  });

  it('편지 본문이 한국어 문장으로만 구성된다', () => {
    const letter = composeLetter(sample, '지침', new Date());
    const text = letterToText(letter);
    expect(text).not.toMatch(/[{}]/);
    expect(text).not.toMatch(/undefined|null/);
    const paragraphs = letterParagraphs(letter);
    expect(paragraphs.length).toBeGreaterThanOrEqual(5);
    paragraphs.forEach((p) => expect(p.trim().length).toBeGreaterThan(5));
  });

  it('해시는 같은 입력에 같은 값을 낸다', () => {
    expect(hash('오늘의 위로 벽')).toBe(hash('오늘의 위로 벽'));
    expect(hash('a')).not.toBe(hash('b'));
  });
});
