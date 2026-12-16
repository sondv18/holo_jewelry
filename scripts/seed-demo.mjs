// SPDX-License-Identifier: GPL-3.0-or-later
// Tạo cửa hàng dùng thử trên máy chủ đang chạy (chỉ để phát triển / kiểm thử, không dùng cho dữ liệu thật).
//   JW_SEED_USER=chu JW_SEED_PASS=... JW_SEED_PIN=... node scripts/seed-demo.mjs http://127.0.0.1:48250
// Bỏ trống mật khẩu / PIN thì tự sinh ngẫu nhiên và ghi vào .devdata/tai-khoan-mau.txt (không in ra màn hình).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const base = (process.argv[2] ?? 'http://127.0.0.1:48250').replace(/\/$/, '');
const user = process.env.JW_SEED_USER || 'chu';
const pass = process.env.JW_SEED_PASS || crypto.randomBytes(9).toString('base64url');
const pin = process.env.JW_SEED_PIN || String(crypto.randomInt(1000, 9999));
const staffPass = crypto.randomBytes(9).toString('base64url');
const pinCashier = String(crypto.randomInt(1000, 9999));
const pinAppraiser = String(crypto.randomInt(1000, 9999));
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let cookie = '';
let csrf = '';
async function call(method, url, body, headers = {}) {
  const res = await fetch(base + '/api/v1' + url, {
    method,
    headers: { 'content-type': 'application/json', cookie, 'x-csrf-token': csrf, ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const sc = res.headers.get('set-cookie');
  if (sc) cookie = sc.split(';')[0];
  const j = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${JSON.stringify(j)}`);
  return j;
}

const st = await call('GET', '/setup/status');
if (st.setup) {
  console.log('Cửa hàng đã được thiết lập, bỏ qua.');
  process.exit(0);
}
await call('POST', '/setup', { storeName: 'Tiệm vàng Minh Anh (mẫu)', adminUsername: user, adminFullName: 'Chủ tiệm', adminPassword: pass, adminPin: pin, sampleData: true });
await call('POST', '/auth/login', { username: user, password: pass });
csrf = (await call('GET', '/auth/me')).csrfToken;
await call('POST', '/admin/users', { username: 'thungan', fullName: 'Thu ngân Lan', role: 'cashier', password: staffPass, pin: pinCashier, active: true });
await call('POST', '/admin/users', { username: 'kiemdinh', fullName: 'Thợ kiểm định Hùng', role: 'appraiser', password: staffPass, pin: pinAppraiser, active: true });
await call('POST', '/shifts/open', { openingCashMinor: 50_000_000 });

const board = await call('GET', '/jewelry/prices');
const price = (code) => board.find((b) => b.goldType.code === code).current;
const gid = (code) => board.find((b) => b.goldType.code === code).goldType.id;
const item = async (code) => call('GET', `/jewelry/items/by-code/${code}`);
const txn = (body) => call('POST', '/jewelry/txns', { sell: [], buy: [], payments: [], ...body }, { 'idempotency-key': crypto.randomUUID() });

// Bán nhẫn trơn 1 chỉ
const n1 = await item('DEMO-N01');
await txn({ customerName: 'Chị Hoa', customerPhone: '0901000001', sell: [{ itemId: n1.id, pricePerChiMinor: price('9999').sellPerChiMinor }], payments: [{ method: 'cash', amountMinor: n1.priceNowMinor }] });
// Đổi: khách bán nhẫn cũ 18K, mua bông tai 18K
const b1 = await item('DEMO-B01');
const q = await call('POST', '/jewelry/quote', {
  sell: [{ itemId: b1.id, pricePerChiMinor: price('18K').sellPerChiMinor }],
  buy: [{ name: 'Nhẫn cũ 18K', goldTypeId: gid('18K'), grossWeightLy: 180, stoneWeightLy: 0, pricePerChiMinor: price('18K').buyPerChiMinor, appraisalNote: 'Thử axit, đạt 18K' }],
});
await txn({
  customerName: 'Anh Tuấn',
  customerPhone: '0901000002',
  sell: [{ itemId: b1.id, pricePerChiMinor: price('18K').sellPerChiMinor }],
  buy: [{ name: 'Nhẫn cũ 18K', goldTypeId: gid('18K'), grossWeightLy: 180, stoneWeightLy: 0, pricePerChiMinor: price('18K').buyPerChiMinor, appraisalNote: 'Thử axit, đạt 18K' }],
  payments: q.netMinor === 0 ? [] : [{ method: 'cash', amountMinor: Math.abs(q.netMinor) }],
});

fs.mkdirSync(path.join(root, '.devdata'), { recursive: true });
fs.writeFileSync(
  path.join(root, '.devdata', 'tai-khoan-mau.txt'),
  `Máy chủ: ${base}\nChủ tiệm: ${user} / ${pass} / PIN ${pin}\nThu ngân: thungan / ${staffPass} / PIN ${pinCashier}\nThợ kiểm định: kiemdinh / ${staffPass} / PIN ${pinAppraiser}\n`,
);
console.log('Đã tạo dữ liệu mẫu. Tài khoản ghi ở .devdata/tai-khoan-mau.txt');
