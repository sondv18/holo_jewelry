// SPDX-License-Identifier: GPL-3.0-or-later
// Excel đơn hàng hằng ngày: tùy chọn trong Sao lưu, mặc định bật, giữ 5 bản gần nhất.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { Client, createProduct, idem, makeEnv, openShift, receive, type TestEnv } from './helpers.ts';
import { exportOrdersExcel, ordersExcelDir, runDailyOrdersExcel } from '../apps/server/src/application/ordersExcel.ts';

let env: TestEnv;
let admin: Client;
const DAY = 86400_000;
// exceljs là phụ thuộc của apps/server, nạp từ đó để đọc lại file đã xuất.
const ExcelJS = createRequire(new URL('../apps/server/package.json', import.meta.url))('exceljs') as typeof import('exceljs');

beforeEach(async () => {
  env = await makeEnv();
  admin = await Client.login(env);
});
afterEach(async () => {
  await env.close();
});

async function sellThree() {
  const p = await createProduct(admin, 'Nước ngọt Cola', [{ unit: 'Lon', factor: 1, retail: 10000, wholesale: 9000, barcode: '8930000000011' }]);
  await receive(admin, p.unitIdByFactor(1), 10000, 7000);
  await openShift(admin);
  const d = await admin.ok<any>('POST', '/sales/drafts', {});
  await admin.ok('POST', `/sales/drafts/${d.id}/items`, { barcode: '8930000000011', qtyMilli: 3000 });
  const fresh = await admin.ok<any>('GET', `/sales/drafts/${d.id}`);
  const r = await admin.req(
    'POST',
    `/sales/drafts/${d.id}/checkout`,
    { expectedVersion: fresh.version, payments: [{ method: 'cash', amountMinor: 30000, tenderedMinor: 30000 }], debtMinor: 0 },
    { 'idempotency-key': idem() },
  );
  expect(r.statusCode).toBe(201);
  return r.json();
}

describe('Excel đơn hàng hằng ngày', () => {
  it('mặc định bật; hôm nay chưa xuất, qua ngày thì xuất đúng 1 file có đơn và dòng hàng; chạy lại không xuất trùng', async () => {
    const settings = await admin.ok<any>('GET', '/settings');
    expect(settings.backupOrdersExcel).toBe(true);
    await sellThree();
    expect(await runDailyOrdersExcel(env.ctx)).toEqual([]); // ngày đang bán chưa xuất
    env.clock.now += DAY;
    expect(await runDailyOrdersExcel(env.ctx)).toEqual(['DonHang_2026-12-14.xlsx']);
    expect(await runDailyOrdersExcel(env.ctx)).toEqual([]);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(path.join(ordersExcelDir(env.ctx), 'DonHang_2026-12-14.xlsx'));
    const orders = wb.getWorksheet('Đơn phụ kiện')!;
    expect(orders.rowCount).toBe(2);
    expect(orders.getRow(2).getCell(8).value).toBe(30000); // Tổng tiền
    expect(orders.getRow(2).getCell(11).value).toBe('Tiền mặt');
    const items = wb.getWorksheet('Chi tiết phụ kiện')!;
    expect(items.rowCount).toBe(2);
    expect(items.getRow(2).getCell(3).value).toBe('Nước ngọt Cola');
    expect(items.getRow(2).getCell(5).value).toBe(3);
    expect(wb.getWorksheet('Giao dịch vàng')!.rowCount).toBe(1); // chỉ tiêu đề
  });

  it('giao dịch vàng (đổi: bán món + mua lại vàng cũ) vào trang Giao dịch vàng và Chi tiết vàng, trọng lượng theo chỉ', async () => {
    const types = Object.fromEntries((await admin.ok<any[]>('GET', '/jewelry/gold-types')).map((g) => [g.code, g.id]));
    await admin.ok('POST', '/jewelry/prices', { effectiveAt: null, prices: [{ goldTypeId: types['18K'], buyPerChiMinor: 6_000_000, sellPerChiMinor: 6_400_000 }] });
    const it18 = await admin.ok<any>('POST', '/jewelry/items', { name: 'Nhẫn nữ 18K', category: 'Nhẫn', kind: 'jewelry', goldTypeId: types['18K'], grossWeightLy: 215, stoneWeightLy: 25, laborMinor: 650_000, stonePriceMinor: 300_000, costMinor: 1_500_000 });
    await openShift(admin);
    const sell = [{ itemId: it18.id, pricePerChiMinor: 6_400_000 }];
    const buy = [{ name: 'Nhẫn cũ 18K', goldTypeId: types['18K'], grossWeightLy: 200, stoneWeightLy: 0, pricePerChiMinor: 6_000_000, appraisalNote: 'Đạt 18K' }];
    // bán 13.110.000 (1,9 chỉ × 6.400.000 + công 650.000 + đá 300.000); mua lại 2 chỉ 18K trừ hao hụt = 11.640.000; khách trả 1.470.000
    const r = await admin.req('POST', '/jewelry/txns', { sell, buy, payments: [{ method: 'cash', amountMinor: 1_470_000 }], customerName: 'Chị Hoa', customerPhone: '0900000002' }, { 'idempotency-key': idem() });
    expect(r.statusCode).toBe(200);
    const t = r.json();
    expect(t.kind).toBe('exchange');
    env.clock.now += DAY;
    expect(await runDailyOrdersExcel(env.ctx)).toEqual(['DonHang_2026-12-14.xlsx']);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(path.join(ordersExcelDir(env.ctx), 'DonHang_2026-12-14.xlsx'));
    const g = wb.getWorksheet('Giao dịch vàng')!;
    expect(g.rowCount).toBe(2);
    expect(g.getRow(2).getCell(3).value).toBe('Đổi');
    expect(g.getRow(2).getCell(9).value).toBe(13_110_000); // tiền bán ra
    expect(g.getRow(2).getCell(10).value).toBe(11_640_000); // tiền mua vào
    expect(g.getRow(2).getCell(12).value).toBe(1_470_000);
    expect(g.getRow(2).getCell(13).value).toBe('Tiền mặt');
    const d = wb.getWorksheet('Chi tiết vàng')!;
    expect(d.rowCount).toBe(3);
    expect(d.getRow(2).getCell(2).value).toBe('Bán ra');
    expect(d.getRow(2).getCell(8).value).toBe(1.9); // 190 ly vàng = 1,9 chỉ
    expect(d.getRow(3).getCell(2).value).toBe('Mua vào');
    expect(wb.getWorksheet('Đơn phụ kiện')!.rowCount).toBe(1);
  });

  it('API liệt kê và tải về; thu ngân không có quyền; tên file lạ bị chặn', async () => {
    await sellThree();
    env.clock.now += DAY;
    await runDailyOrdersExcel(env.ctx);
    admin = await Client.login(env); // phiên cũ hết hạn sau khi đồng hồ qua ngày
    const list = await admin.ok<any>('GET', '/admin/orders-excel');
    expect(list.enabled).toBe(true);
    expect(list.keep).toBe(5);
    expect(list.items.map((f: any) => f.name)).toEqual(['DonHang_2026-12-14.xlsx']);
    const dl = await admin.get('/admin/orders-excel/DonHang_2026-12-14.xlsx/download');
    expect(dl.statusCode).toBe(200);
    expect(dl.headers['content-type']).toContain('spreadsheetml');
    expect((await admin.get('/admin/orders-excel/..%2Fpos.db/download')).statusCode).toBe(422);
    await admin.ok('POST', '/admin/users', { username: 'thungan', fullName: 'Thu Ngân', role: 'cashier', password: 'cashier123', pin: '5555', active: true });
    const cashier = await Client.login(env, 'thungan', 'cashier123');
    expect((await cashier.get('/admin/orders-excel')).statusCode).toBe(403);
  });

  it('giữ 5 bản gần nhất, cả ở thư mục sao lưu ngoài', async () => {
    const ext = path.join(env.dir, 'usb');
    env.ctx.setSetting('backupExternalDir', ext);
    await sellThree();
    const dir = ordersExcelDir(env.ctx);
    fs.mkdirSync(path.join(ext, 'excel'), { recursive: true });
    for (let d = 1; d <= 6; d++) {
      const n = `DonHang_2026-12-0${d}.xlsx`;
      fs.writeFileSync(path.join(dir, n), 'x');
      fs.writeFileSync(path.join(ext, 'excel', n), 'x');
    }
    fs.writeFileSync(path.join(dir, 'ghi-chu.txt'), 'không phải file Excel đơn, không được xóa');
    expect(await exportOrdersExcel(env.ctx, '20261214')).toBe('DonHang_2026-12-14.xlsx');
    const kept = fs.readdirSync(dir).filter((f) => f.startsWith('DonHang_')).sort();
    expect(kept).toEqual(['DonHang_2026-12-03.xlsx', 'DonHang_2026-12-04.xlsx', 'DonHang_2026-12-05.xlsx', 'DonHang_2026-12-06.xlsx', 'DonHang_2026-12-14.xlsx']);
    expect(fs.readdirSync(path.join(ext, 'excel')).sort()).toEqual(kept);
    expect(fs.existsSync(path.join(dir, 'ghi-chu.txt'))).toBe(true);
  });

  it('ngày không có đơn không tạo file; tắt tùy chọn thì không xuất', async () => {
    expect(await exportOrdersExcel(env.ctx, '20261214')).toBeNull();
    const s = await admin.ok<any>('GET', '/settings');
    await admin.ok('PUT', '/settings', { ...s, backupOrdersExcel: false, timezone: undefined });
    expect((await admin.ok<any>('GET', '/settings')).backupOrdersExcel).toBe(false);
    await sellThree();
    env.clock.now += DAY;
    expect(await runDailyOrdersExcel(env.ctx)).toEqual([]);
    expect(fs.readdirSync(ordersExcelDir(env.ctx))).toEqual([]);
  });
});
