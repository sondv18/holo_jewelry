// SPDX-License-Identifier: GPL-3.0-or-later
// Đổi ly ra gram để hiển thị: làm tròn nửa lên tới mg bằng số nguyên, không lệch do sai số số thực.
import { describe, expect, it } from 'vitest';
import { lyToGramText, parseGram } from '../packages/shared/src/gold.ts';

describe('ly -> gram (hiển thị)', () => {
  it('nửa mg làm tròn lên (1 ly = 37,5 mg)', () => {
    expect(lyToGramText(1)).toBe('0,038');
    expect(lyToGramText(11)).toBe('0,413');
    expect(lyToGramText(13)).toBe('0,488');
  });
  it('số chẵn và 0', () => {
    expect(lyToGramText(0)).toBe('0,000');
    expect(lyToGramText(100)).toBe('3,750');
    expect(lyToGramText(1000)).toBe('37,500');
    expect(lyToGramText(-100)).toBe('-3,750');
  });
  it('khứ hồi với nhập gram', () => {
    for (const ly of [1, 7, 55, 100, 125, 999]) expect(parseGram(lyToGramText(ly))).toBe(ly);
  });
});
