// SPDX-License-Identifier: GPL-3.0-or-later
// Không hiện "-0 ₫" / "-0": số 0 (kể cả -0) luôn không dấu; khoản trừ bằng 0 hiện "0 ₫".
import { describe, expect, it } from 'vitest';
import { formatChi, formatMinus, formatMoney, formatQty } from '../packages/shared/src/index.ts';

const nb = (s: string) => s.replace(/\s/g, ' ');

describe('định dạng số 0 không mang dấu âm', () => {
  it('tiền -0 và âm rất nhỏ hiện 0 ₫', () => {
    expect(nb(formatMoney(-0))).toBe('0 ₫');
    expect(nb(formatMoney(-0.4))).toBe('0 ₫');
    expect(nb(formatMoney(-1500))).toBe('-1.500 ₫');
  });
  it('khoản trừ: dương hiện dấu trừ, bằng 0 thì không', () => {
    expect(nb(formatMinus(0))).toBe('0 ₫');
    expect(nb(formatMinus(-0))).toBe('0 ₫');
    expect(nb(formatMinus(250000))).toBe('-250.000 ₫');
  });
  it('số lượng và trọng lượng 0', () => {
    expect(formatQty(-0)).toBe('0');
    expect(formatChi(0)).toBe('0');
    expect(formatChi(-0)).toBe('0');
    expect(formatChi(-125)).toBe('-1,25');
  });
});
