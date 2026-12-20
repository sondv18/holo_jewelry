# Nhật ký thay đổi

## 0.1.1 — 2026-12-20 (Hướng dẫn trong phần mềm)
- Hành trình hướng dẫn liền mạch qua 8 màn (Tổng quan → Cài đặt tiệm → Bảng giá vàng → Kho trang sức → Quầy vàng → Giao dịch vàng → Sổ vàng & báo cáo → Kiểm kê vàng); nút ❓ "Từ màn này đến hết" / "Chỉ màn này"; trang Hướng dẫn xem từ đầu hoặc tiếp tục từ chỗ dừng.
- Bỏ qua màn / bước không có quyền, bộ đếm "Màn x/y · Bước a/b"; khung hướng dẫn theo màu chủ đạo. Xem docs/release-notes/v0.1.1.md.

## 0.1.0 — 2026-12-16 (bản đầu tiên)
- Dựng từ khuôn HOLO POS: đăng nhập, phân quyền + PIN duyệt, ca làm việc, khách hàng, bán phụ kiện theo số lượng, sao lưu / khôi phục, tiếng Việt / English, chế độ máy chủ (Docker + Caddy), launcher Windows và bộ cài.
- Bảng giá vàng theo tuổi vàng (9999, 24K, 18K, 14K, 10K, bạc 925), lịch sử giá, hẹn giờ hiệu lực, màn hình bảng giá.
- Kho trang sức theo mã riêng từng món, trọng lượng lưu số nguyên ly; in tem mã vạch.
- Quầy vàng: bán, mua lại (kiểm định, hao hụt), đổi; giá khóa lúc chốt, báo khi giá vừa đổi; sửa giá / giảm giá có duyệt; hủy giao dịch.
- Sổ vàng nhập / xuất, tồn theo tuổi vàng, lãi gộp, kiểm kê vàng, xuất Excel; ca làm việc tính thu / chi quầy vàng.
- Vai trò mới Thợ kiểm định.
- Sửa lỗi khuôn: màn kiểm kê hàng hóa nhận đúng phiếu nháp (`draft`).
