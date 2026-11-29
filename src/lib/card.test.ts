import { describe, expect, it } from 'vitest';
import { wrapText } from './card';

const measure = (s: string) => s.length * 10;

describe('카드 글자 배치', () => {
  it('폭에 맞춰 줄을 나눈다', () => {
    const lines = wrapText('가나다라마바사아자차카타파하', 100, measure);
    expect(lines.length).toBe(2);
    lines.forEach((l) => expect(l.length).toBeLessThanOrEqual(10));
  });

  it('문단(줄바꿈)을 유지한다', () => {
    const lines = wrapText('첫 문단\n둘째 문단', 100, measure);
    expect(lines).toEqual(['첫 문단', '둘째 문단']);
  });

  it('빈 문단은 건너뛴다', () => {
    expect(wrapText('\n\n', 100, measure)).toEqual([]);
  });

  it('마지막 줄에 한 글자만 남기지 않는다', () => {
    const lines = wrapText('가나다라마바사아자차카타', 100, measure);
    expect(lines[lines.length - 1].length).toBeGreaterThanOrEqual(4);
  });

  it('닫는 문장부호는 줄 첫머리에 두지 않는다', () => {
    const lines = wrapText('가나다라마바사아자!차카', 95, measure);
    expect(lines[1].startsWith('!')).toBe(false);
  });
});
