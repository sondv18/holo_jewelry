# 03 · Kế hoạch xây dựng — HOLO Jewelry

Nguyên tắc:
- **Dựng từ khuôn HOLO POS** (`D:/ai_code/pos_local`, chỉ đọc): giữ đăng nhập, phân quyền + PIN, i18n,
  giao diện, launcher Windows, bộ cài, Docker, CI, bán phụ kiện theo số lượng, sao lưu; thêm lõi vàng bạc.
  Khuôn gốc: `D:/ai_code/content_holoai/docs/KHUON-DU-AN.md`.
- Mỗi giai đoạn kết thúc bằng một bản dùng được. Test đặt tên theo mã BR trong `02-dac-ta.md`.
- Giấy phép & miễn trừ bắt buộc: `MIEN-TRU-TRACH-NHIEM.md`, `DIEU-KHOAN-BO-SUNG.md`, `SECURITY.md`, ô đồng ý ở Thiết lập lần đầu.

## Tên

| | Giá trị |
|---|---|
| Tên hiển thị | HOLO Jewelry |
| Tên kỹ thuật (exe, thư mục dữ liệu, registry, mutex) | `JewelryHoloAI` |
| Repo dự kiến | `sondv18/holo_jewelry` (thư mục máy `D:/ai_code/holo_jewelry`) — **chưa tạo** |
| Thư mục dữ liệu Windows | `%LOCALAPPDATA%\JewelryHoloAI\data`, file `jewelry.db` |
| Tiền tố biến môi trường | `JW_` (`JW_DATA_DIR`, `JW_WEB_DIR`, `JW_PORT`, `JW_MODE`, `JW_ALLOW_LAN`, `JW_PUBLIC_HOSTS`, `JW_SETUP_TOKEN`) |
| Khóa localStorage | `jw.` |
| Cookie phiên | `jwsid` |
| Gói | `@jewelry/shared`, `@jewelry/web`, `@jewelry/server` |
| Cổng mặc định | 48250 (Vite dev 5350) |
| Ảnh Docker | `ghcr.io/sondv18/holo_jewelry` |

> Đã phát hành thì **không đổi tên kỹ thuật**.

## Giai đoạn 0 — Dựng khung ✅
- Sao chép pos_local, đổi tên theo bảng trên; phiên bản 0.1.0 ở cả 4 `package.json`.
- Sửa lỗi khuôn: màn Kiểm kê so trạng thái `'open'` trong khi máy chủ dùng `'draft'`.
- Vai trò thêm **Thợ kiểm định**; quyền `gold.price`, `jewelry.sell`, `jewelry.buyback`, `jewelry.appraise`, `jewelry.stock`.
- Menu mới (Quầy vàng, Kho vàng, Phụ kiện & dịch vụ, Quản trị); màu vàng kim; biểu tượng viên kim cương (favicon, đăng nhập, `launcher/assets/app.ico`).

## Giai đoạn 1 — Lõi vàng bạc → bản 0.1 ✅ (chưa đóng gói / phát hành)
| Màn hình | Ghi chú |
|---|---|
| Quầy vàng | bán theo mã tem, mua lại (kiểm định, hao hụt), đổi, giảm giá, sửa giá có PIN, in phiếu |
| Bảng giá vàng | giá hiện hành, cập nhật / hẹn giờ, lịch sử + Excel, tuổi vàng, màn hình bảng giá |
| Kho trang sức | nhập / sửa / xuất món, lọc, in tem mã vạch, sổ vàng từng món, Excel |
| Giao dịch vàng | danh sách, chi tiết, in lại, hủy |
| Sổ vàng & báo cáo | tồn theo tuổi vàng, sổ nhập / xuất, lãi gộp, Excel |
| Kiểm kê vàng | quét mã, cân lại, chốt |
| Ca làm việc | thu / chi quầy vàng vào tiền mặt dự kiến |

Dữ liệu mẫu: chọn ở Thiết lập lần đầu, hoặc `JW_SEED_PASS=... node scripts/seed-demo.mjs http://127.0.0.1:48250`.

**Xong khi:** typecheck, lint, `TZ=UTC pnpm test`, build qua; thử trên trình duyệt cổng 48250 bán / mua lại / đổi với dữ liệu mẫu.

## Giai đoạn 2 — 0.2
- Cọc và đặt chế tác / sửa món: phiếu nhận, công đoạn, thợ, bàn giao, trả cọc.
- Phân quyền theo chi nhánh, chuyển món giữa quầy.
- In giấy đảm bảo / phiếu bảo hành món; mẫu tem nhiều khổ.
- Báo cáo chênh lệch giá mua bán theo ngày; cảnh báo món tồn lâu.

## Giai đoạn 3 — sau
- Kết nối cân điện tử (cổng COM / USB).
- Nhắc khách qua Zalo / SMS; cổng tra cứu giá cho khách.
- Hóa đơn điện tử qua nhà cung cấp bên ngoài.
