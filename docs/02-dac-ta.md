# 02 · Đặc tả nghiệp vụ — HOLO Jewelry

Quy ước: trọng lượng lưu **số nguyên ly** (1 lượng = 10 chỉ, 1 chỉ = 10 phân = 100 ly, 1 chỉ = 3,75 g);
giá vàng niêm yết **theo chỉ**; tiền số nguyên đồng; thời gian ms UTC. Test mang tên mã BR nằm ở
`tests/jewelry.test.ts`. Mã nguồn chính: `packages/shared/src/gold.ts`, `apps/server/src/application/jewelry.ts`.

## Đơn vị, tuổi vàng, bảng giá
- **BR-01** Trọng lượng lưu số nguyên ly; nhập theo chỉ (tối đa 2 chữ số thập phân) hoặc gram (làm tròn tới ly); hiển thị "x chỉ y phân z ly" và gram.
- **BR-02** Khởi tạo sẵn 6 tuổi vàng: 9999, 24K, 18K, 14K, 10K, bạc 925 (hàm lượng phần vạn, hao hụt mua lại mặc định). Mã tuổi vàng không trùng.
- **BR-03** Giá bán một món = trọng lượng vàng × giá bán ra một chỉ / 100 (làm tròn nửa lên tới đồng) + tiền công + tiền đá.
- **BR-04** Cập nhật giá cần quyền `gold.price` (chủ, quản lý). Mỗi lần cập nhật là một bản ghi mới (lịch sử), không sửa bản cũ; ghi nhật ký.
- **BR-05** Giá hiện hành của một tuổi vàng là bản ghi có thời điểm hiệu lực lớn nhất nhưng không sau thời điểm xét. Giá hẹn giờ chưa áp dụng cho tới giờ hiệu lực.
- **BR-06** Không đặt giá hiệu lực lùi về quá khứ (dung sai 1 phút). Giá bán ra phải ≥ giá mua vào và > 0.

## Món trang sức, sổ vàng
- **BR-07** Mỗi món một mã riêng không trùng (tự sinh `JW` + 6 số nếu bỏ trống); tra cứu theo mã không phân biệt hoa thường.
- **BR-08** Trọng lượng vàng = tổng − đá; đá không được lớn hơn tổng. Nhập món ghi sổ vàng **nhập** theo trọng lượng vàng.
- **BR-09** Chỉ sửa món còn trong kho. Đổi trọng lượng, tuổi vàng, tiền công, tiền đá, giá vốn phải có lý do; sửa tiền công / tiền đá cần quyền sửa giá; ghi nhật ký trước / sau; phần chênh trọng lượng ghi sổ vàng điều chỉnh.
- **BR-10** Xuất món khỏi kho (nấu lại, trả nhà cung cấp, chuyển chế tác) cần quyền điều chỉnh kho và lý do; ghi sổ vàng **xuất**.

## Giao dịch bán / mua lại / đổi
- **BR-11** Giao dịch khóa giá tại thời điểm chốt (lưu giá niêm yết và giá áp dụng từng dòng); cập nhật bảng giá sau đó không thay đổi chứng từ. Món bán chuyển trạng thái *Đã bán*.
- **BR-12** Giá thu ngân thấy khác giá hiện hành (bảng giá vừa đổi) ⇒ từ chối `PRICE_CHANGED`, giao diện tải giá mới để kiểm tra lại.
- **BR-13** Sửa giá tay (bán hoặc mua) phải có lý do và người có quyền `products.price_override` (hoặc nhập PIN người đó); lưu người duyệt.
- **BR-14** Vàng mua lại phải được người có quyền `jewelry.appraise` (thợ kiểm định, quản lý, chủ) xác nhận, ghi kết quả kiểm định và người kiểm định.
- **BR-15** Mua lại phải ghi tên và số điện thoại người bán; có ô ghi chú giấy tờ theo yêu cầu pháp lý địa phương.
- **BR-16** Tiền mua lại = (tổng − đá) trừ hao hụt (phần vạn, mặc định theo tuổi vàng) × giá mua vào; không hoàn tiền công. Hao hụt thấp hơn mặc định coi như sửa giá (BR-13).
- **BR-17** Đổi món: chênh lệch = tiền bán − giảm giá − tiền mua lại; dương khách trả, âm tiệm trả. Tổng thanh toán phải đúng bằng chênh lệch (không bán nợ hàng vàng); tiệm trả khách chỉ bằng tiền mặt hoặc chuyển khoản.
- **BR-18** Vàng mua lại vào kho thành một món *Vàng cũ* có mã riêng, giá vốn = số tiền đã trả, ghi sổ vàng nhập. Có thể ghi mã món tiệm đã bán trước đây (chỉ nhận món ở trạng thái *Đã bán*).
- **BR-19** Giảm giá chỉ trên tiền công + tiền đá (không giảm vào giá trị vàng), phải có lý do; vượt hạn mức theo vai trò cần PIN người có hạn mức đủ. Một giao dịch cần nhiều duyệt thì gom nhiều PIN.
- **BR-20** Chống gửi trùng: cùng `Idempotency-Key` chỉ tạo một giao dịch.
- **BR-21** Hủy giao dịch cần quyền hủy (hoặc PIN) và lý do; món bán trả về kho, vàng mua lại bị loại khỏi kho, sổ vàng đảo ngược, tiền đảo trong ca đang mở. Không hủy được nếu món vàng cũ đã bán hoặc xuất (lập giao dịch điều chỉnh mới).
- **BR-22** Đối soát ca: tiền mặt dự kiến = đầu ca + bán hàng + thu nợ + thu quầy vàng − chi mua lại vàng.
- **BR-30** Chưa mở ca thì không chốt giao dịch.

## Sổ vàng, kiểm kê, báo cáo
- **BR-23** Sổ vàng theo tuổi vàng: tồn đầu + nhập − xuất = tồn cuối, khớp tổng trọng lượng món đang trong kho.
- **BR-24** Phiếu kiểm kê chụp danh sách món trong kho lúc tạo; mỗi lúc một phiếu nháp; quét mã + cân lại (bỏ trống = đúng sổ); món ngoài danh sách thì báo.
- **BR-25** Chốt kiểm kê (quyền điều chỉnh kho): món chưa quét thành *Mất / thiếu*, lệch trọng lượng cập nhật món và sổ vàng; có chênh lệch phải ghi chú.
- **BR-26** Lãi gộp vàng = doanh thu bán − giảm giá − giá vốn món đã bán; kèm tổng mua lại theo tuổi vàng.
- **BR-27** Phân quyền: thợ kiểm định không bán; thu ngân không nhập / xuất món, không cập nhật giá.
- **BR-28** Xuất Excel: danh sách món, giao dịch, lịch sử giá, sổ vàng (tổng hợp + chi tiết).
- **BR-29** Nhật ký ghi cập nhật giá, sửa món, giảm giá, sửa giá, hủy giao dịch, kiểm kê.

## Vai trò
| Vai trò | Quyền chính |
|---|---|
| Chủ (admin) | Tất cả |
| Quản lý | Tất cả trừ tài khoản, cài đặt, khôi phục |
| Thu ngân | Bán, mua lại (cần thợ kiểm định duyệt), giảm giá trong hạn mức, khách hàng, ca |
| Thợ kiểm định | Kiểm định vàng mua lại, xem kho, kiểm kê, in tem |
