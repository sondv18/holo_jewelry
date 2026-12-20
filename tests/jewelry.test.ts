// SPDX-License-Identifier: GPL-3.0-or-later
// Kiểm thử nghiệp vụ vàng bạc theo mã BR trong docs/02-dac-ta.md.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buyQuote, formatChi, formatWeightParts, goldValue, parseChi, parseGram, sellQuote } from '@jewelry/shared';
import { Client, idem, makeEnv, openShift, type TestEnv } from './helpers.ts';

let env: TestEnv;
let admin: Client;
let types: Record<string, string>;

beforeEach(async () => {
  env = await makeEnv();
  admin = await Client.login(env);
  const list = await admin.ok<any[]>('GET', '/jewelry/gold-types');
  types = Object.fromEntries(list.map((g) => [g.code, g.id]));
});
afterEach(async () => {
  await env.close();
});

async function user(role: string, username: string, pin: string) {
  await admin.ok('POST', '/admin/users', { username, fullName: `${role} ${username}`, role, password: 'matkhau123', pin, active: true });
  return Client.login(env, username, 'matkhau123');
}
async function approve(c: Client, username: string, pin: string, permission: string): Promise<string> {
  return (await c.ok<any>('POST', '/auth/approve', { username, pin, permission })).token;
}
async function setPrices(c: Client = admin, p: Record<string, [number, number]> = { '18K': [6_000_000, 6_400_000], '9999': [8_300_000, 8_500_000], '24K': [8_200_000, 8_450_000] }, effectiveAt?: number) {
  return c.ok('POST', '/jewelry/prices', {
    effectiveAt: effectiveAt ?? null,
    prices: Object.entries(p).map(([code, [buy, sell]]) => ({ goldTypeId: types[code], buyPerChiMinor: buy, sellPerChiMinor: sell })),
  });
}
async function item(over: Record<string, unknown> = {}) {
  return admin.ok<any>('POST', '/jewelry/items', {
    name: 'Nhẫn nữ 18K',
    category: 'Nhẫn',
    kind: 'jewelry',
    goldTypeId: types['18K'],
    grossWeightLy: 215,
    stoneWeightLy: 25,
    laborMinor: 650_000,
    stonePriceMinor: 300_000,
    costMinor: 1_500_000,
    ...over,
  });
}
function txn(c: Client, body: Record<string, unknown>, headers: Record<string, string> = {}) {
  return c.req('POST', '/jewelry/txns', { sell: [], buy: [], payments: [], ...body }, { 'idempotency-key': idem(), ...headers });
}
const sellLine = (itemId: string, price = 6_400_000, extra: Record<string, unknown> = {}) => ({ itemId, pricePerChiMinor: price, ...extra });
const buyLine = (extra: Record<string, unknown> = {}) => ({
  name: 'Nhẫn cũ 18K',
  goldTypeId: types['18K'],
  grossWeightLy: 200,
  stoneWeightLy: 0,
  pricePerChiMinor: 6_000_000,
  appraisalNote: 'Thử đá, đạt 18K',
  ...extra,
});
const cash = (n: number) => [{ method: 'cash', amountMinor: n }];

describe('Tính toán vàng (thuần)', () => {
  it('BR-01: trọng lượng lưu số nguyên ly; quy đổi chỉ / phân / ly / gram', () => {
    expect(parseChi('1,25')).toBe(125);
    expect(parseChi('2')).toBe(200);
    expect(parseChi('1.234')).toBeNull();
    expect(parseGram('3,75')).toBe(100);
    expect(parseGram('1')).toBe(27); // 26,67 ly làm tròn
    expect(formatWeightParts(125)).toBe('1 chỉ 2 phân 5 ly');
    expect(formatWeightParts(1000)).toBe('10 chỉ');
    expect(formatChi(125)).toBe('1,25');
    expect(formatChi(130)).toBe('1,3');
  });
  it('BR-03: giá món = trọng lượng vàng × giá bán ra + tiền công + tiền đá, làm tròn nửa lên tới đồng', () => {
    expect(goldValue(190, 6_400_000)).toBe(12_160_000);
    expect(goldValue(1, 6_400_050)).toBe(64_001); // 64000,5 -> 64001
    expect(sellQuote({ goldWeightLy: 190, sellPerChiMinor: 6_400_000, laborMinor: 650_000, stoneMinor: 300_000 }).totalMinor).toBe(13_110_000);
  });
  it('BR-16: mua lại = (tổng - đá) trừ hao hụt × giá mua vào, không hoàn tiền công', () => {
    const q = buyQuote({ grossWeightLy: 200, stoneWeightLy: 20, lossBp: 300, buyPerChiMinor: 6_000_000 });
    expect(q.goldWeightLy).toBe(180);
    expect(q.lossWeightLy).toBe(5); // 5,4 -> 5
    expect(q.netWeightLy).toBe(175);
    expect(q.amountMinor).toBe(10_500_000);
    expect(() => buyQuote({ grossWeightLy: 10, stoneWeightLy: 11, lossBp: 0, buyPerChiMinor: 1 })).toThrow();
  });
});

describe('Tuổi vàng, bảng giá', () => {
  it('BR-02: có sẵn 6 tuổi vàng mặc định, mã không trùng', async () => {
    expect(Object.keys(types).sort()).toEqual(['10K', '14K', '18K', '24K', '9999', 'B925'].sort());
    const r = await admin.post('/jewelry/gold-types', { code: '18K', name: 'Trùng', metal: 'gold', purity: 7500, buybackLossBp: 0 });
    expect(r.statusCode).toBe(409);
  });

  it('BR-04: cập nhật giá nhiều lần trong ngày, mỗi lần là một dòng lịch sử; thu ngân không được cập nhật', async () => {
    await setPrices();
    env.clock.now += 3600_000;
    await setPrices(admin, { '18K': [6_050_000, 6_450_000] });
    const hist = await admin.ok<any[]>('GET', `/jewelry/prices/history?goldTypeId=${types['18K']}`);
    expect(hist.map((h) => h.sellPerChiMinor)).toEqual([6_450_000, 6_400_000]);
    const board = await admin.ok<any[]>('GET', '/jewelry/prices');
    expect(board.find((b) => b.goldType.code === '18K').current.sellPerChiMinor).toBe(6_450_000);
    const cashier = await user('cashier', 'thungan', '5555');
    const r = await cashier.post('/jewelry/prices', { prices: [{ goldTypeId: types['18K'], buyPerChiMinor: 1, sellPerChiMinor: 2 }] });
    expect(r.statusCode).toBe(403);
  });

  it('BR-05: giá đặt trước cho thời điểm sau chưa áp dụng cho tới khi đến giờ hiệu lực', async () => {
    await setPrices();
    await setPrices(admin, { '18K': [6_100_000, 6_600_000] }, env.clock.now + 2 * 3600_000);
    let board = await admin.ok<any[]>('GET', '/jewelry/prices');
    const b18 = board.find((b) => b.goldType.code === '18K');
    expect(b18.current.sellPerChiMinor).toBe(6_400_000);
    expect(b18.scheduled.sellPerChiMinor).toBe(6_600_000);
    env.clock.now += 2 * 3600_000;
    board = await admin.ok<any[]>('GET', '/jewelry/prices');
    expect(board.find((b) => b.goldType.code === '18K').current.sellPerChiMinor).toBe(6_600_000);
  });

  it('BR-06: không đặt giá hiệu lực lùi về quá khứ; giá bán ra phải >= giá mua vào', async () => {
    expect((await admin.post('/jewelry/prices', { effectiveAt: env.clock.now - 3600_000, prices: [{ goldTypeId: types['18K'], buyPerChiMinor: 1, sellPerChiMinor: 2 }] })).statusCode).toBe(422);
    expect((await admin.post('/jewelry/prices', { prices: [{ goldTypeId: types['18K'], buyPerChiMinor: 7_000_000, sellPerChiMinor: 6_000_000 }] })).statusCode).toBe(422);
  });
});

describe('Món trang sức, sổ vàng', () => {
  it('BR-07: mỗi món một mã riêng, tự sinh khi bỏ trống, không trùng', async () => {
    const a = await item();
    const b = await item();
    expect(a.code).toMatch(/^JW\d{6}$/);
    expect(b.code).not.toBe(a.code);
    expect((await admin.post('/jewelry/items', { name: 'X', kind: 'jewelry', goldTypeId: types['18K'], grossWeightLy: 10, code: a.code })).statusCode).toBe(409);
    expect((await admin.ok<any>('GET', `/jewelry/items/by-code/${a.code.toLowerCase()}`)).id).toBe(a.id);
  });

  it('BR-08: trọng lượng vàng = tổng - đá; đá không lớn hơn tổng; nhập món ghi sổ vàng nhập', async () => {
    const a = await item();
    expect(a.goldWeightLy).toBe(190);
    expect(a.history).toEqual([expect.objectContaining({ direction: 'in', weightLy: 190, refType: 'stock_in' })]);
    expect((await admin.post('/jewelry/items', { name: 'X', kind: 'jewelry', goldTypeId: types['18K'], grossWeightLy: 10, stoneWeightLy: 20 })).statusCode).toBe(422);
  });

  it('BR-09: sửa trọng lượng / tiền công phải có lý do, ghi sổ vàng phần chênh và nhật ký trước-sau', async () => {
    const a = await item();
    const body = { name: a.name, category: a.category, kind: a.kind, goldTypeId: a.goldTypeId, grossWeightLy: 220, stoneWeightLy: 25, laborMinor: 650_000, stonePriceMinor: 300_000, costMinor: 1_500_000 };
    expect((await admin.put(`/jewelry/items/${a.id}`, body)).statusCode).toBe(422);
    const u = await admin.ok<any>('PUT', `/jewelry/items/${a.id}`, { ...body, reason: 'Cân lại' });
    expect(u.goldWeightLy).toBe(195);
    expect(u.history.at(-1)).toMatchObject({ direction: 'in', weightLy: 5, refType: 'adjust' });
    const audit = env.ctx.db.get<any>("SELECT metadata_json FROM audit_logs WHERE action = 'jw_item.update'");
    expect(JSON.parse(audit.metadata_json)).toMatchObject({ reason: 'Cân lại', before: { grossWeightLy: 215 }, after: { grossWeightLy: 220 } });
    const cashier = await user('cashier', 'thungan', '5555');
    expect((await cashier.put(`/jewelry/items/${a.id}`, { ...body, reason: 'x' })).statusCode).toBe(403);
  });

  it('BR-10: xuất món khỏi kho phải có lý do và quyền điều chỉnh kho', async () => {
    const a = await item();
    expect((await admin.post(`/jewelry/items/${a.id}/out`, { reason: '' })).statusCode).toBe(422);
    const o = await admin.ok<any>('POST', `/jewelry/items/${a.id}/out`, { reason: 'Gửi xưởng nấu lại' });
    expect(o.status).toBe('out');
    expect(o.history.at(-1)).toMatchObject({ direction: 'out', weightLy: 190 });
  });
});

describe('Giao dịch bán / mua lại / đổi', () => {
  it('BR-30: chưa mở ca không chốt giao dịch', async () => {
    await setPrices();
    const a = await item();
    const r = await txn(admin, { sell: [sellLine(a.id)], payments: cash(13_110_000) });
    expect(r.statusCode).toBe(409);
    expect(r.json().code).toBe('SHIFT_REQUIRED');
  });

  it('BR-11: bán khóa giá tại thời điểm chốt; cập nhật bảng giá sau đó không đổi chứng từ', async () => {
    await setPrices();
    await openShift(admin);
    const a = await item();
    const t = (await txn(admin, { sell: [sellLine(a.id)], payments: cash(13_110_000) })).json();
    expect(t.kind).toBe('sale');
    expect(t.netMinor).toBe(13_110_000);
    expect(t.lines[0]).toMatchObject({ pricePerChiMinor: 6_400_000, goldAmountMinor: 12_160_000, laborMinor: 650_000, stoneMinor: 300_000 });
    env.clock.now += 60_000;
    await setPrices(admin, { '18K': [6_500_000, 7_000_000] });
    const again = await admin.ok<any>('GET', `/jewelry/txns/${t.id}`);
    expect(again.lines[0].pricePerChiMinor).toBe(6_400_000);
    expect(again.netMinor).toBe(13_110_000);
    expect((await admin.ok<any>('GET', `/jewelry/items/${a.id}`)).status).toBe('sold');
  });

  it('BR-12: giá trên màn hình khác bảng giá hiện hành thì báo PRICE_CHANGED, không chốt', async () => {
    await setPrices();
    await openShift(admin);
    const a = await item();
    const r = await txn(admin, { sell: [sellLine(a.id, 6_300_000)], payments: cash(1) });
    expect(r.statusCode).toBe(409);
    expect(r.json().code).toBe('PRICE_CHANGED');
    expect(r.json().details[0]).toMatchObject({ shownMinor: 6_300_000, currentMinor: 6_400_000 });
  });

  it('BR-13: sửa giá tay cần lý do và người có quyền duyệt; lưu giá niêm yết và giá áp dụng', async () => {
    await setPrices();
    const cashier = await user('cashier', 'thungan', '5555');
    await openShift(cashier);
    const a = await item();
    const body = { sell: [sellLine(a.id, 6_300_000, { override: true, overrideReason: 'Khách quen' })], payments: cash(12_920_000) };
    expect((await txn(cashier, { ...body, sell: [sellLine(a.id, 6_300_000, { override: true })] })).statusCode).toBe(422);
    const r = await txn(cashier, body);
    expect(r.statusCode).toBe(428);
    expect(r.json().details.permission).toBe('products.price_override');
    const tok = await approve(cashier, 'admin', '1234', 'products.price_override');
    const t = (await txn(cashier, body, { 'x-approval-token': tok })).json();
    expect(t.lines[0]).toMatchObject({ listPricePerChiMinor: 6_400_000, pricePerChiMinor: 6_300_000, overrideReason: 'Khách quen', overrideApproverName: 'Chủ cửa hàng' });
    expect(t.netMinor).toBe(12_920_000);
  });

  it('BR-14: vàng mua lại phải có thợ kiểm định xác nhận và ghi kết quả', async () => {
    await setPrices();
    const cashier = await user('cashier', 'thungan', '5555');
    await user('appraiser', 'tho', '7777');
    await openShift(cashier);
    const body = { customerName: 'Chị Lan', customerPhone: '0901234567', buy: [buyLine()], payments: cash(11_640_000) };
    expect((await txn(cashier, { ...body, buy: [buyLine({ appraisalNote: '' })] })).statusCode).toBe(422);
    const r = await txn(cashier, body);
    expect(r.statusCode).toBe(428);
    expect(r.json().details.permission).toBe('jewelry.appraise');
    const tok = await approve(cashier, 'tho', '7777', 'jewelry.appraise');
    const t = (await txn(cashier, body, { 'x-approval-token': tok })).json();
    expect(t.lines[0]).toMatchObject({ appraiserName: 'appraiser tho', appraisalNote: 'Thử đá, đạt 18K' });
  });

  it('BR-27c: thợ kiểm định thấy phiếu có dòng mình kiểm định (trước đây danh sách luôn trống), không thấy phiếu khác', async () => {
    await setPrices();
    const cashier = await user('cashier', 'thungan', '5555');
    const tho = await user('appraiser', 'tho', '7777');
    await openShift(cashier);
    const body = { customerName: 'Chị Lan', customerPhone: '0901234567', buy: [buyLine()], payments: cash(11_640_000) };
    const tok = await approve(cashier, 'tho', '7777', 'jewelry.appraise');
    const mine = (await txn(cashier, body, { 'x-approval-token': tok })).json();
    const a = await item();
    const other = (await txn(cashier, { sell: [sellLine(a.id)], payments: cash(13_110_000) })).json();
    const list = (await tho.ok('GET', '/jewelry/txns')) as { id: string }[];
    expect(list.map((x) => x.id)).toEqual([mine.id]);
    expect((await tho.req('GET', `/jewelry/txns/${mine.id}`)).statusCode).toBe(200);
    expect((await tho.req('GET', `/jewelry/txns/${other.id}`)).statusCode).toBe(404);
  });

  it('BR-15: mua lại phải có tên và số điện thoại người bán', async () => {
    await setPrices();
    await openShift(admin);
    const r = await txn(admin, { customerName: 'Chị Lan', buy: [buyLine()], payments: cash(11_640_000) });
    expect(r.statusCode).toBe(422);
  });

  it('BR-16: mua lại trừ hao hụt theo tuổi vàng; giảm hao hụt dưới mức mặc định cần lý do và duyệt', async () => {
    await setPrices();
    await openShift(admin);
    // 18K hao hụt mặc định 3%: 200 ly -> trừ 6 -> 194 ly × 6.000.000 / 100 = 11.640.000
    const t = (await txn(admin, { customerName: 'Chị Lan', customerPhone: '0901234567', buy: [buyLine()], payments: cash(11_640_000) })).json();
    expect(t.kind).toBe('buyback');
    expect(t.lines[0]).toMatchObject({ lossBp: 300, lossWeightLy: 6, netWeightLy: 194, lineTotalMinor: 11_640_000 });
    expect(t.netMinor).toBe(-11_640_000);
    expect(t.payments[0]).toMatchObject({ direction: 'out', amountMinor: 11_640_000 });
    const cashier = await user('cashier', 'thungan', '5555');
    await user('appraiser', 'tho', '7777');
    const tok = await approve(cashier, 'tho', '7777', 'jewelry.appraise');
    const r = await txn(cashier, { customerName: 'A', customerPhone: '0901234567', buy: [buyLine({ lossBp: 0 })], payments: cash(12_000_000) }, { 'x-approval-token': tok });
    expect(r.statusCode).toBe(422); // thiếu lý do
  });

  it('BR-17: đổi món tính chênh lệch; thanh toán phải đúng số; tiệm trả khách không dùng thẻ', async () => {
    await setPrices();
    await openShift(admin);
    const a = await item();
    const base = { customerName: 'Anh Minh', customerPhone: '0912345678', sell: [sellLine(a.id)], buy: [buyLine()] };
    // bán 13.110.000 - mua 11.640.000 = khách trả 1.470.000
    expect((await txn(admin, { ...base, payments: cash(1_000_000) })).statusCode).toBe(422);
    const t = (await txn(admin, { ...base, payments: cash(1_470_000) })).json();
    expect(t.kind).toBe('exchange');
    expect(t.netMinor).toBe(1_470_000);
    // khách bán nhiều hơn mua: tiệm trả, không được trả bằng thẻ
    const b = await item({ grossWeightLy: 50, stoneWeightLy: 0, laborMinor: 100_000, stonePriceMinor: 0 });
    const big = { customerName: 'Anh Minh', customerPhone: '0912345678', sell: [sellLine(b.id)], buy: [buyLine({ grossWeightLy: 500 })] };
    // bán 3.300.000; mua 500 - 15 = 485 ly × 6.000.000 = 29.100.000 -> tiệm trả 25.800.000
    expect((await txn(admin, { ...big, payments: [{ method: 'card', amountMinor: 25_800_000 }] })).statusCode).toBe(422);
    const t2 = (await txn(admin, { ...big, payments: [{ method: 'bank_transfer', amountMinor: 25_800_000 }] })).json();
    expect(t2.netMinor).toBe(-25_800_000);
  });

  it('BR-18: vàng mua lại vào kho thành món vàng cũ có mã riêng, giá vốn = tiền đã trả, ghi sổ vàng nhập', async () => {
    await setPrices();
    await openShift(admin);
    const t = (await txn(admin, { customerName: 'Chị Lan', customerPhone: '0901234567', buy: [buyLine({ stoneWeightLy: 20 })], payments: cash(10_500_000) })).json();
    const code = t.lines[0].itemCode;
    const it = await admin.ok<any>('GET', `/jewelry/items/by-code/${code}`);
    expect(it).toMatchObject({ kind: 'old', source: 'buyback', goldWeightLy: 180, costMinor: 10_500_000, status: 'in_stock' });
    const full = await admin.ok<any>('GET', `/jewelry/items/${it.id}`);
    expect(full.history[0]).toMatchObject({ direction: 'in', weightLy: 180, refType: 'buyback' });
  });

  it('BR-18: mua lại theo mã món tiệm đã bán (khách mang món cũ của tiệm)', async () => {
    await setPrices();
    await openShift(admin);
    const a = await item();
    expect((await txn(admin, { customerName: 'A', customerPhone: '0901234567', buy: [buyLine({ fromItemCode: a.code })], payments: cash(11_640_000) })).statusCode).toBe(409);
    await txn(admin, { sell: [sellLine(a.id)], payments: cash(13_110_000) });
    const t = await txn(admin, { customerName: 'A', customerPhone: '0901234567', buy: [buyLine({ fromItemCode: a.code })], payments: cash(11_640_000) });
    expect(t.statusCode).toBe(200);
  });

  it('BR-19: giảm giá chỉ trên tiền công + tiền đá, phải có lý do, vượt hạn mức thu ngân cần duyệt', async () => {
    await setPrices();
    const cashier = await user('cashier', 'thungan', '5555');
    await openShift(cashier);
    const a = await item();
    // công + đá = 950.000; hạn mức thu ngân mặc định 5% = 47.500
    expect((await txn(cashier, { sell: [sellLine(a.id)], discountMinor: 1_000_000, discountReason: 'x', payments: cash(12_110_000) })).statusCode).toBe(422);
    expect((await txn(cashier, { sell: [sellLine(a.id)], discountMinor: 40_000, payments: cash(13_070_000) })).statusCode).toBe(422);
    const ok = await txn(cashier, { sell: [sellLine(a.id)], discountMinor: 40_000, discountReason: 'Khách quen', payments: cash(13_070_000) });
    expect(ok.statusCode).toBe(200);
    const b = await item();
    const body = { sell: [sellLine(b.id)], discountMinor: 200_000, discountReason: 'Khuyến mãi', payments: cash(12_910_000) };
    const r = await txn(cashier, body);
    expect(r.statusCode).toBe(428);
    const tok = await approve(cashier, 'admin', '1234', 'sales.discount');
    const t = (await txn(cashier, body, { 'x-approval-token': tok })).json();
    expect(t).toMatchObject({ discountMinor: 200_000, discountApproverName: 'Chủ cửa hàng', netMinor: 12_910_000 });
  });

  it('BR-19: một giao dịch cần nhiều duyệt (sửa giá + giảm giá) gom được nhiều PIN', async () => {
    await setPrices();
    const cashier = await user('cashier', 'thungan', '5555');
    await openShift(cashier);
    const a = await item();
    const body = { sell: [sellLine(a.id, 6_300_000, { override: true, overrideReason: 'Khách quen' })], discountMinor: 200_000, discountReason: 'KM', payments: cash(12_720_000) };
    const t1 = await approve(cashier, 'admin', '1234', 'products.price_override');
    const r = await txn(cashier, body, { 'x-approval-token': t1 });
    expect(r.json().details.permission).toBe('sales.discount');
    const t2 = await approve(cashier, 'admin', '1234', 'sales.discount');
    expect((await txn(cashier, body, { 'x-approval-token': `${t1},${t2}` })).statusCode).toBe(200);
  });

  it('BR-20: gửi trùng cùng Idempotency-Key chỉ tạo một giao dịch', async () => {
    await setPrices();
    await openShift(admin);
    const a = await item();
    const key = idem();
    const r1 = await txn(admin, { sell: [sellLine(a.id)], payments: cash(13_110_000) }, { 'idempotency-key': key });
    const r2 = await txn(admin, { sell: [sellLine(a.id)], payments: cash(13_110_000) }, { 'idempotency-key': key });
    expect(r2.json().id).toBe(r1.json().id);
    expect(env.ctx.db.get<any>('SELECT COUNT(*) AS n FROM jw_txns').n).toBe(1);
  });

  it('BR-21: hủy giao dịch cần quyền + lý do; hoàn món về kho, đảo sổ vàng, đảo tiền', async () => {
    await setPrices();
    const cashier = await user('cashier', 'thungan', '5555');
    const shift = await openShift(cashier);
    const a = await item();
    const t = (await txn(cashier, { customerName: 'A', customerPhone: '0901234567', sell: [sellLine(a.id)], buy: [], payments: cash(13_110_000) })).json();
    expect((await cashier.post(`/jewelry/txns/${t.id}/void`, { reason: '' })).statusCode).toBe(422);
    expect((await cashier.post(`/jewelry/txns/${t.id}/void`, { reason: 'Khách đổi ý' })).statusCode).toBe(428);
    const tok = await approve(cashier, 'admin', '1234', 'sales.void');
    const v = await cashier.ok<any>('POST', `/jewelry/txns/${t.id}/void`, { reason: 'Khách đổi ý' }, { 'x-approval-token': tok });
    expect(v.status).toBe('voided');
    const it = await admin.ok<any>('GET', `/jewelry/items/${a.id}`);
    expect(it.status).toBe('in_stock');
    expect(it.history.at(-1)).toMatchObject({ direction: 'in', refType: 'void', weightLy: 190 });
    const sum = await admin.ok<any>('GET', `/shifts/${shift.id ?? shift}`);
    expect(sum.jwCashInMinor - sum.jwCashOutMinor).toBe(0);
  });

  it('BR-21: không hủy được giao dịch mua lại khi món vàng cũ đã bán hoặc xuất', async () => {
    await setPrices();
    await openShift(admin);
    const t = (await txn(admin, { customerName: 'A', customerPhone: '0901234567', buy: [buyLine()], payments: cash(11_640_000) })).json();
    const old = await admin.ok<any>('GET', `/jewelry/items/by-code/${t.lines[0].itemCode}`);
    await admin.ok('POST', `/jewelry/items/${old.id}/out`, { reason: 'Gửi nấu' });
    const r = await admin.post(`/jewelry/txns/${t.id}/void`, { reason: 'Nhầm' });
    expect(r.statusCode).toBe(409);
  });

  it('BR-22: đối soát ca: tiền mặt dự kiến gồm thu bán vàng và chi mua lại', async () => {
    await setPrices();
    const sh = await openShift(admin, 50_000_000);
    const a = await item();
    await txn(admin, { sell: [sellLine(a.id)], payments: cash(13_110_000) });
    await txn(admin, { customerName: 'A', customerPhone: '0901234567', buy: [buyLine()], payments: cash(11_640_000) });
    const s = await admin.ok<any>('GET', `/shifts/${sh.id ?? sh}`);
    expect(s.jwCashInMinor).toBe(13_110_000);
    expect(s.jwCashOutMinor).toBe(11_640_000);
    expect(s.expectedCashMinor).toBe(50_000_000 + 13_110_000 - 11_640_000);
  });
});

describe('Sổ vàng, kiểm kê, báo cáo, phân quyền', () => {
  it('BR-23: sổ vàng tồn đầu + nhập - xuất = tồn cuối theo tuổi vàng', async () => {
    await setPrices();
    await openShift(admin);
    const a = await item();
    await item({ grossWeightLy: 100, stoneWeightLy: 0 });
    env.clock.now += 3600_000;
    await txn(admin, { sell: [sellLine(a.id)], payments: cash(13_110_000) });
    await txn(admin, { customerName: 'A', customerPhone: '0901234567', buy: [buyLine()], payments: cash(11_640_000) });
    const r = await admin.ok<any>('GET', `/jewelry/ledger?goldTypeId=${types['18K']}`);
    const s = r.summary[0];
    expect(s).toMatchObject({ openingLy: 0, inLy: 190 + 100 + 200, outLy: 190, closingLy: 300 });
    const stock = await admin.ok<any[]>('GET', '/jewelry/stock');
    const w = stock.filter((x) => x.goldCode === '18K').reduce((acc, x) => acc + x.goldWeightLy, 0);
    expect(w).toBe(s.closingLy);
    const x = await admin.get('/jewelry/ledger?format=xlsx');
    expect(x.statusCode).toBe(200);
  });

  it('BR-24: kiểm kê chụp danh sách món trong kho, một phiếu nháp một lúc, quét mã + cân lại', async () => {
    const a = await item();
    const b = await item();
    const c = await admin.ok<any>('POST', '/jewelry/counts', {});
    expect(c.total).toBe(2);
    expect((await admin.post('/jewelry/counts', {})).statusCode).toBe(409);
    const s = await admin.ok<any>('POST', `/jewelry/counts/${c.id}/scan`, { code: a.code, countedWeightLy: 213 });
    expect(s.foundCount).toBe(1);
    expect(s.weightDiffLy).toBe(-2);
    const late = await item();
    expect((await admin.post(`/jewelry/counts/${c.id}/scan`, { code: late.code })).statusCode).toBe(409);
    void b;
  });

  it('BR-25: chốt kiểm kê: món thiếu thành mất, lệch trọng lượng cập nhật món và sổ vàng, phải ghi chú', async () => {
    const a = await item();
    const b = await item();
    const c = await admin.ok<any>('POST', '/jewelry/counts', {});
    await admin.ok('POST', `/jewelry/counts/${c.id}/scan`, { code: a.code, countedWeightLy: 213 });
    expect((await admin.post(`/jewelry/counts/${c.id}/confirm`, {})).statusCode).toBe(422);
    const done = await admin.ok<any>('POST', `/jewelry/counts/${c.id}/confirm`, { note: 'Mòn, thiếu 1 món đang tìm' });
    expect(done.status).toBe('confirmed');
    const ia = await admin.ok<any>('GET', `/jewelry/items/${a.id}`);
    expect(ia).toMatchObject({ grossWeightLy: 213, goldWeightLy: 188 });
    expect(ia.history.at(-1)).toMatchObject({ direction: 'out', weightLy: 2, refType: 'count' });
    expect((await admin.ok<any>('GET', `/jewelry/items/${b.id}`)).status).toBe('lost');
  });

  it('BR-26: lãi gộp = doanh thu bán - giảm giá - giá vốn món đã bán', async () => {
    await setPrices();
    await openShift(admin);
    const a = await item();
    await txn(admin, { sell: [sellLine(a.id)], discountMinor: 110_000, discountReason: 'KM', payments: cash(13_000_000) });
    const p = await admin.ok<any>('GET', '/jewelry/profit');
    expect(p).toMatchObject({ revenueMinor: 13_110_000, discountMinor: 110_000, costMinor: 1_500_000, grossProfitMinor: 11_500_000 });
  });

  it('BR-27: phân quyền: thợ kiểm định không bán, thu ngân không xuất món / không nhập món', async () => {
    await setPrices();
    const tho = await user('appraiser', 'tho', '7777');
    const cashier = await user('cashier', 'thungan', '5555');
    await openShift(admin);
    const a = await item();
    expect((await txn(tho, { sell: [sellLine(a.id)], payments: cash(13_110_000) })).statusCode).toBe(403);
    expect((await cashier.post(`/jewelry/items/${a.id}/out`, { reason: 'abc' })).statusCode).toBe(403);
    expect((await cashier.post('/jewelry/items', { name: 'X', kind: 'jewelry', goldTypeId: types['18K'], grossWeightLy: 10 })).statusCode).toBe(403);
  });

  it('BR-27b: thu ngân chỉ xem chi tiết giao dịch mình lập (khớp danh sách), chủ / quản lý xem tất cả', async () => {
    await setPrices();
    await openShift(admin);
    const a = await item();
    const r = await txn(admin, { sell: [sellLine(a.id)], payments: cash(13_110_000) });
    expect(r.statusCode).toBe(200);
    const id = r.json().id;
    const cashier = await user('cashier', 'thungan', '5555');
    const tho = await user('appraiser', 'tho', '7777');
    expect((await cashier.req('GET', `/jewelry/txns/${id}`)).statusCode).toBe(404);
    expect((await tho.req('GET', `/jewelry/txns/${id}`)).statusCode).toBe(404);
    expect((await admin.req('GET', `/jewelry/txns/${id}`)).statusCode).toBe(200);
    await admin.ok('POST', '/admin/users', { username: 'quanly', fullName: 'Quản lý', role: 'manager', password: 'matkhau123', pin: '8888', active: true });
    const ql = await Client.login(env, 'quanly', 'matkhau123');
    expect((await ql.req('GET', `/jewelry/txns/${id}`)).statusCode).toBe(200);
  });

  it('BR-28: xuất Excel danh sách món, giao dịch, lịch sử giá', async () => {
    await setPrices();
    await item();
    for (const u of ['/jewelry/items?format=xlsx', '/jewelry/txns?format=xlsx', '/jewelry/prices/history?format=xlsx', '/jewelry/items?format=csv']) {
      const r = await admin.get(u);
      expect(r.statusCode, u).toBe(200);
    }
  });

  it('BR-29: nhật ký ghi cập nhật giá, giảm giá và hủy giao dịch', async () => {
    await setPrices();
    await openShift(admin);
    const a = await item();
    const t = (await txn(admin, { sell: [sellLine(a.id)], discountMinor: 10_000, discountReason: 'KM', payments: cash(13_100_000) })).json();
    await admin.ok('POST', `/jewelry/txns/${t.id}/void`, { reason: 'Nhập nhầm' });
    const acts = env.ctx.db.all<any>('SELECT action FROM audit_logs').map((r: any) => r.action);
    expect(acts).toEqual(expect.arrayContaining(['gold_price.post', 'jw_txn.create', 'jw_txn.void']));
    const m = JSON.parse(env.ctx.db.get<any>("SELECT metadata_json FROM audit_logs WHERE action = 'jw_txn.create'").metadata_json);
    expect(m).toMatchObject({ discountMinor: 10_000, discountReason: 'KM' });
  });
});
