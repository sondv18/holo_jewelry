# HOLO Jewelry

Phần mềm quản lý tiệm vàng bạc, trang sức: bảng giá vàng, kho món theo mã, bán / mua lại / đổi vàng, sổ vàng theo trọng lượng. Dùng theo một trong hai cách:

- **Cài trên một máy Windows** tại quầy: không cần Internet, dữ liệu nằm trên máy của bạn.
- **Cài lên máy chủ (VPS)**: chủ và nhân viên vào bằng trình duyệt Chrome từ bất cứ đâu, kể cả điện thoại 4G.

 Phần mềm tự do, giấy phép **GPL-3.0-or-later**, dùng miễn phí, phi thương mại.

## Tính năng chính

- Bảng giá vàng mua vào / bán ra theo chỉ cho từng tuổi vàng (9999, 24K, 18K, 14K, 10K, bạc 925…), cập nhật nhiều lần mỗi ngày, có lịch sử, hẹn giờ hiệu lực, màn hình bảng giá cho khách.
- Kho trang sức theo mã riêng từng món (tem mã vạch): tuổi vàng, trọng lượng tổng / đá / vàng (chỉ, phân, ly hoặc gram), tiền công, tiền đá, giá vốn.
- Quầy vàng: quét tem để bán, giá khóa lúc chốt; mua lại vàng của khách (kiểm định, trừ hao hụt); đổi món tính chênh lệch; sửa giá, giảm giá có PIN duyệt.
- Sổ vàng nhập / xuất theo trọng lượng, tồn theo tuổi vàng, lãi gộp, kiểm kê bằng quét mã + cân lại, xuất Excel.
- Ca làm việc đối soát tiền mặt gồm thu bán vàng và chi mua lại.
- Vai trò Chủ / Quản lý / Thu ngân / Thợ kiểm định; nhật ký thao tác.
- Bán phụ kiện, dịch vụ theo số lượng (hộp, túi, đánh bóng, khắc chữ), khách hàng, báo cáo.
- In phiếu, in tem; sao lưu tự động, mã hóa tùy chọn, khôi phục có kiểm tra.

> Giá vàng trong phần mềm do cửa hàng tự nhập, **không phải nguồn giá chính thức**; phiếu in **không thay thế** chứng từ theo quy định quản lý kinh doanh vàng. Xem [MIEN-TRU-TRACH-NHIEM.md](MIEN-TRU-TRACH-NHIEM.md).

## Cài đặt (người dùng)

Tải tại [trang Releases](https://github.com/sondv18/holo_jewelry/releases): `JewelryHoloAI-<phiên bản>-Setup.exe` (cài cho người dùng hiện tại, không cần quyền Administrator) hoặc bản `portable.zip` (giải nén và chạy `JewelryHoloAI.exe`). Yêu cầu Windows 10/11 64-bit có Microsoft Edge. Xem [hướng dẫn nhanh](docs/user-guide/HUONG-DAN-NHANH.txt).

## Cài lên máy chủ (VPS)

Một lệnh trên VPS Ubuntu/Debian (Docker + HTTPS tự động):

```bash
curl -fsSL https://raw.githubusercontent.com/sondv18/holo_jewelry/main/deploy/install.sh -o install.sh
sudo bash install.sh
```

Chi tiết: [Cài HOLO Jewelry lên máy chủ](docs/user-guide/cai-dat-may-chu-vps.md). Image: `ghcr.io/sondv18/holo_jewelry`.

## Phát triển

Mã nguồn: https://github.com/sondv18/holo_jewelry


Yêu cầu: Node.js ≥ 26 (dùng `node:sqlite`), pnpm 10, Windows để build launcher.

```powershell
pnpm install
pnpm test            # kiểm thử (vitest), gồm BR-01..BR-30 nghiệp vụ vàng
pnpm typecheck
pnpm build           # build web (Vite) + bundle server (esbuild)
pnpm package         # đóng gói release/ (launcher C#, runtime Node, portable zip, Setup.exe nếu có NSIS)
```

Chạy thử khi phát triển: `pnpm --filter @jewelry/server dev` (cổng 48250, dữ liệu theo `JW_DATA_DIR`) và `pnpm --filter @jewelry/web dev` (Vite proxy `/api`).

Cấu trúc:

| Thư mục | Nội dung |
|---|---|
| `apps/server` | Fastify + node:sqlite, nghiệp vụ trong `src/application`, HTTP trong `src/http` |
| `apps/web` | React + Vite + Tailwind, quầy vàng tại `src/pages/jewelry`, bán phụ kiện tại `src/pages/pos` |
| `packages/shared` | Đơn vị vàng (`gold.ts`), tiền tệ số nguyên, VietQR, mã vạch, phân quyền, schema zod dùng chung |
| `launcher` | Launcher C# .NET Framework 4.8 (khay hệ thống, chạy server ẩn, mở Edge `--app`) |
| `installer` | Script NSIS |
| `docs` | Mô tả sản phẩm, đặc tả (01–03), kiến trúc, ADR, hướng dẫn |

## Giấy phép

Copyright © HOLO Jewelry contributors. Phát hành theo [GNU GPL v3 hoặc mới hơn](LICENSE). Phần mềm cung cấp "nguyên trạng", không bảo hành. Các thành phần bên thứ ba giữ giấy phép riêng (xem `THIRD_PARTY_LICENSES.txt` trong bản phát hành).

## Miễn trừ trách nhiệm, điều khoản bổ sung, bảo mật

HOLO Jewelry được cung cấp **nguyên trạng, không có bảo hành**. Tác giả chỉ chịu trách nhiệm về bản phát hành chính thức tại kho mã này; **bản do người khác sửa đổi, đóng gói lại hoặc tải từ nguồn khác thuộc trách nhiệm của người sửa đổi, phân phối**, kể cả lỗi bảo mật do họ gây ra.

- [MIEN-TRU-TRACH-NHIEM.md](MIEN-TRU-TRACH-NHIEM.md): miễn trừ trách nhiệm (tiếng Việt, có tóm tắt tiếng Anh).
- [DIEU-KHOAN-BO-SUNG.md](DIEU-KHOAN-BO-SUNG.md): điều khoản bổ sung theo Điều 7 GPL-3 (bản sửa đổi phải ghi rõ, không dùng tên và thương hiệu HOLO, bồi hoàn).
- [SECURITY.md](SECURITY.md): cơ chế bảo mật và cách báo lỗ hổng (báo riêng, không mở issue công khai).

The additional terms under GPLv3 section 7 in `DIEU-KHOAN-BO-SUNG.md` apply to this program and all modified versions.
