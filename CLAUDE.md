# HOLO Jewelry — ghi chú cho AI/agent

- Phần mềm quản lý tiệm vàng bạc, trang sức. Dựng từ khuôn HOLO POS (`D:/ai_code/pos_local`, chỉ đọc). Tên kỹ thuật `JewelryHoloAI`, tiền tố `JW_`, cổng 48250, gói `@jewelry/*`, localStorage `jw.`, cookie `jwsid`, DB `jewelry.db`.
- Lõi vàng: `packages/shared/src/gold.ts` (ly, chỉ, gram; `goldValue`, `sellQuote`, `buyQuote` thuần), `jewelry-contracts.ts` (zod), `apps/server/src/application/jewelry.ts` (tuổi vàng, bảng giá có lịch sử, món theo mã, giao dịch bán / mua lại / đổi, sổ vàng `jw_ledger`, kiểm kê), migration `0002_jewelry`. Giao diện `apps/web/src/pages/jewelry/*`, in tem / phiếu `print/PrintJewelry.tsx`.
- Bất biến: trọng lượng số nguyên LY (1 chỉ = 100 ly); giá theo chỉ; giao dịch khóa giá lúc chốt; mọi biến động trọng lượng ghi `jw_ledger`; tiền số nguyên đồng; thời gian ms UTC; ghi trong `tx()` + audit; migration chỉ thêm mới; 428 ⇒ PIN, nhiều token duyệt gửi cách dấu phẩy trong `X-Approval-Token`.
- Test: `tests/jewelry.test.ts` đặt tên theo mã BR-01..BR-30; `tests/i18n.test.ts` đòi mọi `t('...')` có bản dịch (`node scripts/i18n.mjs missing`, thêm vào `packages/shared/src/i18n/en/jewelry.ts`). Chạy `TZ=UTC pnpm test`.
- Node: `export PATH="/d/ai_code/pos_local/.tools/node:$PATH"`. Dữ liệu mẫu: `JW_SEED_PASS=... node scripts/seed-demo.mjs http://127.0.0.1:48250` (tài khoản ghi `.devdata/tai-khoan-mau.txt`).
- Không font-weight 800. Không nhúng khóa / mật khẩu mặc định. Giữ MIEN-TRU / DIEU-KHOAN-BO-SUNG / SECURITY và ô đồng ý ở Thiết lập lần đầu.
