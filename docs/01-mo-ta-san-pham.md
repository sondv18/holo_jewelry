# 01 · Mô tả sản phẩm — HOLO Jewelry

## Dành cho ai
Tiệm vàng bạc, trang sức quy mô nhỏ và vừa: một quầy hoặc vài quầy, chủ tiệm, thu ngân, thợ kiểm định.
Chạy trên một máy Windows không cần Internet, hoặc trên máy chủ (VPS) truy cập bằng trình duyệt.

## Bài toán
- Giá vàng thay đổi nhiều lần trong ngày; mỗi giao dịch phải tính theo giá **tại thời điểm chốt** và giữ nguyên về sau.
- Mỗi món trang sức là duy nhất: tuổi vàng, trọng lượng tổng, trọng lượng đá, tiền công khác nhau, nên quản lý theo **mã riêng từng món** (tem mã vạch), không theo số lượng.
- Mua lại vàng của khách cần người có chuyên môn kiểm định, trừ hao hụt theo chính sách, lưu thông tin người bán.
- Chủ tiệm cần biết tồn vàng theo **trọng lượng** từng tuổi vàng, sổ nhập / xuất, lãi gộp, và đối soát tiền cuối ca.

## Tính năng bản 0.1
| Nhóm | Nội dung |
|---|---|
| Bảng giá vàng | Giá mua vào / bán ra theo chỉ cho từng tuổi vàng (9999, 24K, 18K, 14K, 10K, bạc 925, thêm được); cập nhật nhiều lần / ngày, có lịch sử, hẹn giờ hiệu lực; màn hình bảng giá cỡ lớn cho khách xem |
| Kho trang sức | Mỗi món một mã (tự sinh `JW000001` hoặc tự đặt); loại (trang sức, vàng miếng / nhẫn trơn, vàng cũ); trọng lượng tổng / đá / vàng (nhập theo chỉ hoặc gram); tiền công, tiền đá, giá vốn, chứng từ; giá bán hiện tại tính theo bảng giá; in tem mã vạch |
| Quầy vàng | Quét mã tem để bán; mua lại vàng của khách (kiểm định, hao hụt); đổi món tính chênh lệch; giảm giá trên tiền công + đá; sửa giá có PIN duyệt; in phiếu |
| Giao dịch vàng | Lọc theo ngày, loại, khách, mã món; xem giá đã chốt, người kiểm định, người duyệt; in lại; hủy có lý do và PIN |
| Sổ vàng & báo cáo | Tồn theo tuổi vàng (định giá theo giá mua / bán hiện hành); sổ nhập / xuất theo trọng lượng (tồn đầu, nhập, xuất, tồn cuối); lãi gộp; xuất Excel |
| Kiểm kê vàng | Quét từng món, cân lại; chốt: món thiếu ghi mất, lệch trọng lượng ghi sổ vàng |
| Ca làm việc | Tiền mặt dự kiến gồm thu bán vàng và chi mua lại; đối soát cuối ca |
| Phụ kiện & dịch vụ | Giữ nguyên bán hàng theo số lượng của HOLO POS cho hộp, túi, dây, dịch vụ đánh bóng, khắc chữ |
| Kiểm soát chung | Vai trò Chủ / Quản lý / Thu ngân / Thợ kiểm định; PIN duyệt; nhật ký người / thời điểm / lý do; chống gửi trùng; sao lưu; tiếng Việt / tiếng Anh; sáng / tối |

## Ngoài phạm vi bản 0.1
Cọc, đặt / sửa chế tác, bàn giao; nhiều chi nhánh; hóa đơn điện tử; kết nối cân điện tử; lấy giá vàng tự động từ nguồn ngoài.

## Lưu ý pháp lý
Giá vàng trong phần mềm do cửa hàng tự nhập, **không phải nguồn giá vàng chính thức**. Phiếu in từ phần mềm
**không thay thế** hóa đơn, chứng từ theo quy định về quản lý hoạt động kinh doanh vàng. Cửa hàng tự xác minh
yêu cầu pháp lý (giấy phép, chứng từ, thông tin người bán, lưu trữ) trước khi triển khai.
