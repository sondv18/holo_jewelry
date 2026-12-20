// SPDX-License-Identifier: GPL-3.0-or-later
// Tính toán vàng bạc thuần (không I/O). Trọng lượng lưu số nguyên LY (đơn vị nhỏ nhất).
// 1 lượng (cây) = 10 chỉ; 1 chỉ = 10 phân; 1 phân = 10 ly. 1 chỉ = 3,75 g => 1 ly = 0,0375 g.
// Giá vàng niêm yết theo CHỈ (đồng / chỉ). Tiền là số nguyên đồng.
import { divRoundHalfUp } from './money.ts';

export const LY_PER_PHAN = 10;
export const LY_PER_CHI = 100;
export const LY_PER_LUONG = 1000;
/** 1 ly = 37,5 mg => 1 gram = 1000/37,5 ly */
export const MG_PER_LY_X10 = 375; // 37,5 mg * 10 để giữ số nguyên

export type Metal = 'gold' | 'silver';

/** Tuổi vàng mặc định khi khởi tạo cửa hàng. purity: phần vạn (9999 = 99,99%). */
export const DEFAULT_GOLD_TYPES: { code: string; name: string; metal: Metal; purity: number; buybackLossBp: number }[] = [
  { code: '9999', name: 'Vàng 9999 (vàng miếng, nhẫn trơn)', metal: 'gold', purity: 9999, buybackLossBp: 0 },
  { code: '24K', name: 'Vàng 24K', metal: 'gold', purity: 9990, buybackLossBp: 50 },
  { code: '18K', name: 'Vàng 18K', metal: 'gold', purity: 7500, buybackLossBp: 300 },
  { code: '14K', name: 'Vàng 14K', metal: 'gold', purity: 5850, buybackLossBp: 300 },
  { code: '10K', name: 'Vàng 10K', metal: 'gold', purity: 4160, buybackLossBp: 300 },
  { code: 'B925', name: 'Bạc 925', metal: 'silver', purity: 9250, buybackLossBp: 500 },
];

function assertLy(v: number, what: string): void {
  if (!Number.isSafeInteger(v) || v < 0) throw new GoldError(`${what} phải là số nguyên ly không âm`);
}

export class GoldError extends Error {}

/** Giá trị vàng = trọng lượng (ly) × giá một chỉ / 100, làm tròn nửa lên tới đồng. */
export function goldValue(weightLy: number, perChiMinor: number): number {
  assertLy(weightLy, 'Trọng lượng');
  if (!Number.isSafeInteger(perChiMinor) || perChiMinor < 0) throw new GoldError('Giá vàng không hợp lệ');
  return Number(divRoundHalfUp(BigInt(weightLy) * BigInt(perChiMinor), BigInt(LY_PER_CHI)));
}

/** Trọng lượng vàng = tổng - đá. */
export function goldWeight(grossLy: number, stoneLy: number): number {
  assertLy(grossLy, 'Trọng lượng tổng');
  assertLy(stoneLy, 'Trọng lượng đá');
  if (stoneLy > grossLy) throw new GoldError('Trọng lượng đá không được lớn hơn trọng lượng tổng');
  return grossLy - stoneLy;
}

export interface SellQuoteInput {
  goldWeightLy: number;
  sellPerChiMinor: number;
  laborMinor: number;
  stoneMinor: number;
}
export interface SellQuote {
  goldAmountMinor: number;
  laborMinor: number;
  stoneMinor: number;
  totalMinor: number;
}
/** Giá bán một món = trọng lượng vàng × giá bán ra + tiền công + tiền đá. */
export function sellQuote(i: SellQuoteInput): SellQuote {
  if (!Number.isSafeInteger(i.laborMinor) || i.laborMinor < 0) throw new GoldError('Tiền công không hợp lệ');
  if (!Number.isSafeInteger(i.stoneMinor) || i.stoneMinor < 0) throw new GoldError('Tiền đá không hợp lệ');
  const goldAmountMinor = goldValue(i.goldWeightLy, i.sellPerChiMinor);
  return { goldAmountMinor, laborMinor: i.laborMinor, stoneMinor: i.stoneMinor, totalMinor: goldAmountMinor + i.laborMinor + i.stoneMinor };
}

export interface BuyQuoteInput {
  grossWeightLy: number;
  stoneWeightLy: number;
  /** Hao hụt trừ trên trọng lượng vàng, phần vạn (300 = 3%). */
  lossBp: number;
  buyPerChiMinor: number;
}
export interface BuyQuote {
  goldWeightLy: number;
  lossWeightLy: number;
  netWeightLy: number;
  amountMinor: number;
}
/** Mua lại vàng của khách: (tổng - đá) trừ hao hụt, nhân giá mua vào. Tiền công không hoàn. */
export function buyQuote(i: BuyQuoteInput): BuyQuote {
  const gold = goldWeight(i.grossWeightLy, i.stoneWeightLy);
  if (!Number.isSafeInteger(i.lossBp) || i.lossBp < 0 || i.lossBp > 10000) throw new GoldError('Tỉ lệ hao hụt không hợp lệ');
  const loss = Number(divRoundHalfUp(BigInt(gold) * BigInt(i.lossBp), 10000n));
  const net = gold - loss;
  return { goldWeightLy: gold, lossWeightLy: loss, netWeightLy: net, amountMinor: goldValue(net, i.buyPerChiMinor) };
}

/** Hiển thị trọng lượng dạng "1 chỉ 2 phân 5 ly" (lượng nếu >= 10 chỉ và chẵn). */
export function formatWeightParts(ly: number): string {
  const sign = ly < 0 ? '-' : '';
  let v = Math.abs(ly);
  const parts: string[] = [];
  const chi = Math.floor(v / LY_PER_CHI);
  v -= chi * LY_PER_CHI;
  const phan = Math.floor(v / LY_PER_PHAN);
  const l = v - phan * LY_PER_PHAN;
  if (chi) parts.push(`${chi} chỉ`);
  if (phan) parts.push(`${phan} phân`);
  if (l || parts.length === 0) parts.push(`${l} ly`);
  return sign + parts.join(' ');
}

/** Trọng lượng dạng số chỉ thập phân, vd. 125 ly -> "1,25". */
export function formatChi(ly: number): string {
  const sign = ly < 0 ? '-' : '';
  const v = Math.abs(ly);
  const whole = Math.floor(v / LY_PER_CHI);
  const frac = v % LY_PER_CHI;
  return sign + (frac ? `${whole},${String(frac).padStart(2, '0').replace(/0$/, '')}` : String(whole));
}

/** Đổi ly ra gram (3 chữ số thập phân) để hiển thị. */
export function lyToGramText(ly: number): string {
  // Tính bằng số nguyên (0,1 mg) rồi làm tròn nửa lên tới mg: tránh sai số số thực (1 ly = 0,0375 g -> "0,038", không "0,037")
  const sign = ly < 0 ? '-' : '';
  const mg = Number(divRoundHalfUp(BigInt(Math.abs(Math.trunc(ly))) * BigInt(MG_PER_LY_X10), 10n));
  return `${mg ? sign : ''}${Math.floor(mg / 1000)},${String(mg % 1000).padStart(3, '0')}`;
}

/** Nhập số chỉ (cho phép "1,25" hoặc "1.25", tối đa 2 chữ số thập phân) -> ly. */
export function parseChi(input: string): number | null {
  const s = input.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [a, b = ''] = s.split('.');
  return Number(a) * LY_PER_CHI + Number((b + '00').slice(0, 2));
}

/** Nhập gram -> ly (làm tròn tới ly gần nhất). */
export function parseGram(input: string): number | null {
  const s = input.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,4})?$/.test(s)) return null;
  const [a, b = ''] = s.split('.');
  const mgX10 = BigInt(a!) * 10000n + BigInt((b + '0000').slice(0, 4)); // 0,1 mg
  return Number(divRoundHalfUp(mgX10, BigInt(MG_PER_LY_X10)));
}
