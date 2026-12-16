// SPDX-License-Identifier: GPL-3.0-or-later
// Hợp đồng dữ liệu (zod) cho nghiệp vụ vàng bạc.
import { z } from 'zod';

const money = z.number().int().min(0).max(1e13);
const ly = z.number().int().min(0).max(100_000_000);
const optText = (n: number) =>
  z
    .string()
    .trim()
    .max(n)
    .nullish()
    .transform((v) => (v ? v : null));

export const GoldTypeInput = z.object({
  code: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(120),
  metal: z.enum(['gold', 'silver']),
  purity: z.number().int().min(1).max(10000),
  buybackLossBp: z.number().int().min(0).max(10000),
  sort: z.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
});
export type GoldTypeInput = z.infer<typeof GoldTypeInput>;

export const PriceBoardInput = z.object({
  /** Thời điểm hiệu lực (ms UTC). Bỏ trống = ngay bây giờ. */
  effectiveAt: z.number().int().positive().nullish(),
  note: optText(300),
  prices: z
    .array(z.object({ goldTypeId: z.string().min(1), buyPerChiMinor: money, sellPerChiMinor: money }))
    .min(1)
    .max(50),
});
export type PriceBoardInput = z.infer<typeof PriceBoardInput>;

export const ItemInput = z.object({
  code: z
    .string()
    .trim()
    .max(32)
    .regex(/^[A-Za-z0-9._-]*$/, 'Mã món chỉ gồm chữ, số, dấu chấm, gạch')
    .nullish()
    .transform((v) => (v ? v.toUpperCase() : null)),
  name: z.string().trim().min(1).max(200),
  category: optText(80),
  kind: z.enum(['jewelry', 'bar', 'old']),
  goldTypeId: z.string().min(1),
  grossWeightLy: ly.refine((v) => v > 0, 'Trọng lượng tổng phải lớn hơn 0'),
  stoneWeightLy: ly.default(0),
  laborMinor: money.default(0),
  stonePriceMinor: money.default(0),
  costMinor: money.default(0),
  supplierName: optText(200),
  certificate: optText(200),
  note: optText(500),
  /** Lý do khi sửa trọng lượng / tiền công của món đã có. */
  reason: optText(300),
});
export type ItemInput = z.infer<typeof ItemInput>;

export const ItemOutInput = z.object({ reason: z.string().trim().min(3).max(300) });

const SellLine = z.object({
  itemId: z.string().min(1),
  /** Giá bán ra một chỉ đang hiển thị trên màn hình (để phát hiện bảng giá vừa đổi). */
  pricePerChiMinor: money,
  /** Sửa giá tay: cần quyền products.price_override + lý do. */
  override: z.boolean().default(false),
  overrideReason: optText(300),
});
const BuyLine = z.object({
  name: z.string().trim().min(1).max(200),
  goldTypeId: z.string().min(1),
  grossWeightLy: ly.refine((v) => v > 0, 'Trọng lượng tổng phải lớn hơn 0'),
  stoneWeightLy: ly.default(0),
  lossBp: z.number().int().min(0).max(10000).nullish(),
  pricePerChiMinor: money,
  override: z.boolean().default(false),
  overrideReason: optText(300),
  /** Mã món tiệm đã bán trước đây (nếu khách mang lại món của tiệm). */
  fromItemCode: optText(32),
  appraisalNote: z.string().trim().min(2, 'Ghi kết quả kiểm định').max(500),
});

export const JwTxnInput = z.object({
  customerId: z.string().nullish(),
  customerName: optText(200),
  customerPhone: optText(30),
  customerDoc: optText(100),
  sell: z.array(SellLine).max(50).default([]),
  buy: z.array(BuyLine).max(50).default([]),
  discountMinor: money.default(0),
  discountReason: optText(300),
  payments: z
    .array(z.object({ method: z.enum(['cash', 'bank_transfer', 'card']), amountMinor: money.refine((v) => v > 0) }))
    .max(5)
    .default([]),
  note: optText(500),
});
export type JwTxnInput = z.infer<typeof JwTxnInput>;

export const JwVoidInput = z.object({ reason: z.string().trim().min(3).max(300) });

export const JwCountScanInput = z.object({
  code: z.string().trim().min(1).max(32),
  countedWeightLy: ly.nullish(),
});
export const JwCountConfirmInput = z.object({ note: optText(500) });
