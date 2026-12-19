// SPDX-License-Identifier: GPL-3.0-or-later
// Nội dung các tour của HOLO Jewelry. Chỉ là dữ liệu: câu tiếng Việt gốc (dịch ở ../i18n.ts) + tên data-tour.
// Thêm tour mới: viết một TourDef, thêm vào TOURS, gắn data-tour="..." vào JSX của màn tương ứng,
// thêm bản dịch tiếng Anh vào ../i18n.en.ts. Kiểm thử onboarding.test.ts tự kiểm tra selector có trong mã nguồn.
import type { ChecklistItemDef, JourneyDef, TourDef } from '../types.ts';

const welcome: TourDef = {
  id: 'welcome',
  title: 'Chào mừng đến HOLO Jewelry',
  screen: 'Tổng quan',
  summary: 'Làm quen menu, quầy vàng, giá vàng hiện hành và danh sách việc cần làm.',
  routes: ['/'],
  steps: [
    {
      title: 'Chào mừng đến HOLO Jewelry',
      body: 'Hướng dẫn sẽ đi lần lượt qua các màn chính của tiệm vàng. Bấm "Tiếp" để xem, "Bỏ qua" để dừng; mở lại và tiếp tục bất cứ lúc nào ở mục Hướng dẫn.',
    },
    {
      target: ['nav-main', 'nav-mobile-menu'],
      title: 'Menu chính',
      body: 'Các màn được chia theo nhóm: Quầy vàng, Kho vàng, Phụ kiện & dịch vụ, Quản trị. Bạn chỉ thấy các màn mà tài khoản được phép dùng.',
      side: 'right',
    },
    {
      target: 'nav-counter',
      device: 'desktop',
      optional: true,
      title: 'Quầy vàng (F1)',
      body: 'Bấm đây hoặc phím F1 ở bất kỳ đâu để vào quầy: bán, mua lại, đổi vàng trên một màn hình.',
      side: 'bottom',
    },
    {
      target: 'dash-gold',
      route: '/',
      optional: true,
      title: 'Giá vàng và doanh thu hôm nay',
      body: 'Giá mua vào / bán ra hiện hành theo từng tuổi vàng, doanh thu bán vàng, vàng bán ra và mua vào trong ngày.',
      side: 'bottom',
    },
    {
      target: 'onb-checklist',
      route: '/',
      optional: true,
      title: 'Việc cần làm để bắt đầu',
      body: 'Danh sách 6 việc tự đánh dấu khi bạn làm xong (tính từ dữ liệu của tiệm). Bấm một việc để được hướng dẫn từng bước.',
      side: 'bottom',
    },
    {
      target: 'onb-help',
      title: 'Cần trợ giúp?',
      body: 'Nút ❓ ở góc màn hình mở hướng dẫn từ màn đang xem đến hết, hoặc chỉ màn đó. Trang Hướng dẫn trong menu cho xem lại toàn bộ hoặc tiếp tục từ chỗ dừng.',
      side: 'left',
    },
  ],
};

const storeInfo: TourDef = {
  id: 'store-info',
  title: 'Thông tin tiệm',
  screen: 'Cài đặt tiệm',
  summary: 'Tên, số điện thoại, địa chỉ in trên phiếu giao dịch.',
  routes: ['/settings'],
  perms: ['settings.manage'],
  steps: [
    {
      target: 'settings-store',
      route: '/settings',
      title: 'Thông tin tiệm',
      body: 'Điền số điện thoại, địa chỉ, mã số thuế và lời chào cuối phiếu. Các thông tin này được in trên phiếu bán, mua lại, đổi vàng.',
      side: 'bottom',
    },
    {
      target: 'settings-save',
      title: 'Lưu cài đặt',
      body: 'Bấm "Lưu cài đặt" sau khi sửa. Việc này trong danh sách tự đánh dấu xong khi đã có số điện thoại hoặc địa chỉ.',
      side: 'bottom',
    },
  ],
};

const goldPrices: TourDef = {
  id: 'gold-prices',
  title: 'Bảng giá vàng',
  screen: 'Bảng giá vàng',
  summary: 'Cập nhật giá mua vào / bán ra theo tuổi vàng, lịch sử giá, màn hình bảng giá cho khách.',
  routes: ['/gold-prices'],
  perms: ['gold.price'],
  steps: [
    {
      target: 'gold-board',
      route: '/gold-prices',
      title: 'Giá hiện hành',
      body: 'Giá mua vào và bán ra theo một chỉ cho từng tuổi vàng. Giá do tiệm tự nhập; quầy luôn tính theo giá đang hiệu lực.',
      side: 'top',
    },
    {
      target: 'gold-update',
      title: 'Cập nhật giá',
      body: 'Nhập giá mới cho các tuổi vàng một lần. Có thể hẹn giờ hiệu lực; mọi lần đổi giá đều được lưu lịch sử.',
      side: 'bottom',
    },
    {
      target: 'gold-display',
      title: 'Màn hình bảng giá',
      body: 'Mở bảng giá chữ to, toàn màn hình để treo TV hoặc màn hình phụ cho khách xem.',
      side: 'bottom',
    },
    {
      target: 'gold-tabs',
      title: 'Lịch sử giá và tuổi vàng',
      body: 'Xem lại giá theo ngày, xuất Excel; thêm hoặc sửa tuổi vàng (hàm lượng, tỷ lệ hao hụt khi mua lại).',
      side: 'bottom',
    },
  ],
};

const items: TourDef = {
  id: 'items',
  title: 'Kho trang sức',
  screen: 'Kho trang sức',
  summary: 'Nhập món theo mã, trọng lượng tổng / đá / vàng, tiền công, in tem.',
  routes: ['/jw-items'],
  perms: ['jewelry.stock'],
  steps: [
    {
      target: 'items-filter',
      route: '/jw-items',
      title: 'Tìm và lọc',
      body: 'Gõ mã tem hoặc tên món; lọc theo trạng thái (trong kho, đã bán...), tuổi vàng và loại.',
      side: 'bottom',
    },
    {
      target: 'items-list',
      title: 'Danh sách món',
      body: 'Mỗi món một mã. Giá bán hiện tại tự tính: vàng × giá bán ra + tiền công + tiền đá. Đánh dấu nhiều món để in tem; bấm một dòng để xem, sửa hoặc xuất món.',
      side: 'top',
    },
    {
      target: 'items-add',
      title: 'Nhập món mới',
      body: 'Bấm "Nhập món mới" để mở form. Hướng dẫn sẽ tự đi tiếp khi form hiện ra.',
      side: 'bottom',
      advanceWhen: { appear: 'item-form' },
    },
    {
      target: 'item-form',
      optional: true,
      title: 'Thông tin món',
      body: 'Nhập tên, loại, tuổi vàng, trọng lượng tổng và đá (chỉ, phân, ly hoặc gram), tiền công, giá vốn. Mã để trống thì tự sinh. Bấm Lưu khi xong.',
      side: 'top',
    },
  ],
};

const counter: TourDef = {
  id: 'counter',
  title: 'Quầy vàng',
  screen: 'Quầy vàng',
  summary: 'Bán, mua lại, đổi vàng trên một màn hình; chốt giao dịch và in phiếu.',
  routes: ['/counter'],
  perms: ['jewelry.sell'],
  steps: [
    {
      target: 'counter-open-shift',
      route: '/counter',
      optional: true,
      title: 'Mở ca trước khi giao dịch',
      body: 'Chưa mở ca thì chưa chốt được giao dịch. Bấm "Mở ca", nhập tiền mặt đầu ca, rồi quay lại Quầy vàng.',
      side: 'bottom',
    },
    {
      target: 'counter-scan',
      route: '/counter',
      title: 'Bán ra: quét mã tem',
      body: 'Quét hoặc gõ mã tem rồi Enter để thêm món. Giá khóa theo bảng giá lúc chốt; giá vừa đổi thì quầy báo ngay.',
      side: 'bottom',
    },
    {
      target: 'counter-buyback',
      optional: true,
      title: 'Mua lại vàng của khách',
      body: 'Thêm món mua lại: tuổi vàng, trọng lượng, hao hụt tự trừ theo tuổi vàng. Có cả món bán và món mua lại là giao dịch đổi, tự tính chênh lệch.',
      side: 'top',
    },
    {
      target: 'counter-customer',
      title: 'Khách hàng',
      body: 'Tên và số điện thoại khách. Khi mua lại vàng thì bắt buộc, kèm ghi chú giấy tờ người bán.',
      side: 'left',
    },
    {
      target: 'counter-pay',
      title: 'Thanh toán và chốt',
      body: 'Giảm giá chỉ trên tiền công + đá. Chọn tiền mặt, chuyển khoản hoặc thẻ, bấm "Chốt giao dịch" rồi in phiếu.',
      side: 'left',
    },
  ],
};

const txns: TourDef = {
  id: 'txns',
  title: 'Giao dịch vàng',
  screen: 'Giao dịch vàng',
  summary: 'Tra cứu phiếu bán, mua lại, đổi; in lại, hủy có lý do.',
  routes: ['/jw-txns'],
  steps: [
    {
      target: 'txns-filter',
      route: '/jw-txns',
      title: 'Tìm giao dịch',
      body: 'Chọn khoảng ngày, gõ số phiếu, tên khách, số điện thoại hoặc mã món; lọc bán / mua lại / đổi.',
      side: 'bottom',
    },
    {
      target: 'txns-list',
      title: 'Xem, in lại, hủy',
      body: 'Bấm một phiếu để xem chi tiết từng món, in lại phiếu, hoặc hủy (cần lý do, ghi nhật ký).',
      side: 'top',
    },
  ],
};

const goldLedger: TourDef = {
  id: 'gold-ledger',
  title: 'Sổ vàng và báo cáo',
  screen: 'Sổ vàng & báo cáo',
  summary: 'Tồn vàng theo tuổi vàng, sổ nhập / xuất theo trọng lượng, lãi gộp.',
  routes: ['/gold-ledger'],
  perms: ['inventory.read'],
  steps: [
    {
      target: 'ledger-tabs',
      route: '/gold-ledger',
      title: 'Tồn kho, sổ vàng, lãi gộp',
      body: 'Tồn kho vàng theo tuổi vàng; sổ vàng ghi mọi lần nhập, bán, mua lại, xuất theo trọng lượng; lãi gộp từng tuổi vàng (chủ, quản lý).',
      side: 'bottom',
    },
    {
      target: 'ledger-body',
      title: 'Số liệu',
      body: 'Số món, tổng trọng lượng vàng, giá trị theo giá mua vào và giá bán. Ở thẻ sổ vàng và lãi gộp chọn khoảng ngày, xuất Excel.',
      side: 'top',
    },
  ],
};

const goldCounts: TourDef = {
  id: 'gold-counts',
  title: 'Kiểm kê vàng',
  screen: 'Kiểm kê vàng',
  summary: 'Quét từng món, cân lại, chốt lệch vào sổ vàng.',
  routes: ['/gold-counts'],
  perms: ['inventory.count'],
  steps: [
    {
      target: 'counts-new',
      route: '/gold-counts',
      title: 'Tạo phiếu kiểm kê',
      body: 'Tạo phiếu rồi quét mã từng món đang có trong tủ, cân lại nếu cần. Món thiếu, lệch trọng lượng hiện rõ; người có quyền chốt thì lệch được ghi vào sổ vàng.',
      side: 'bottom',
    },
  ],
};

const printing: TourDef = {
  id: 'printing',
  title: 'In phiếu giao dịch',
  summary: 'Khổ giấy, in im lặng, in lại phiếu đã chốt.',
  routes: [],
  perms: ['settings.manage'],
  steps: [
    {
      target: 'settings-print',
      route: '/settings',
      title: 'Cài đặt in',
      body: 'Chọn khổ giấy 80 mm hoặc 58 mm. Bật "In im lặng" để in thẳng ra máy in mặc định, không hiện hộp thoại.',
      side: 'top',
    },
    {
      target: 'txns-list',
      route: '/jw-txns',
      title: 'In lại phiếu',
      body: 'Bấm vào một giao dịch để xem chi tiết và in lại phiếu.',
      side: 'top',
    },
  ],
};

export const TOURS: TourDef[] = [welcome, storeInfo, goldPrices, items, counter, txns, goldLedger, goldCounts, printing];

/**
 * Hành trình đầy đủ: đi liền mạch qua các màn theo thứ tự nghiệp vụ tiệm vàng
 * (cài đặt tiệm → bảng giá vàng → nhập món vào kho → quầy bán / mua lại / đổi → tra giao dịch → sổ vàng → kiểm kê).
 * Màn người dùng không có quyền thì tự bỏ qua (thu ngân: Tổng quan → Quầy vàng → Giao dịch vàng → Sổ vàng).
 */
export const FULL_JOURNEY: JourneyDef = {
  id: 'journey-full',
  title: 'Hướng dẫn đầy đủ',
  summary: 'Đi lần lượt qua các màn chính, từ cài đặt tiệm, bảng giá vàng, kho trang sức tới quầy vàng và sổ vàng.',
  tourIds: ['welcome', 'store-info', 'gold-prices', 'items', 'counter', 'txns', 'gold-ledger', 'gold-counts'],
  autoStartRoles: ['admin'],
};
export const JOURNEYS: JourneyDef[] = [FULL_JOURNEY];

/** Checklist người mới (chỉ hiện cho chủ tiệm, xem CHECKLIST_PERM). */
export const CHECKLIST: ChecklistItemDef[] = [
  { id: 'store-info', title: 'Điền thông tin tiệm', tourId: 'store-info', fact: 'storeInfo' },
  { id: 'gold-price', title: 'Cập nhật bảng giá vàng', tourId: 'gold-prices', fact: 'hasPrice' },
  { id: 'first-item', title: 'Nhập món trang sức đầu tiên', tourId: 'items', fact: 'hasItem' },
  { id: 'first-txn', title: 'Chốt giao dịch đầu tiên ở quầy', tourId: 'counter', fact: 'hasTxn' },
  { id: 'print', title: 'In phiếu giao dịch', tourId: 'printing', events: ['print:txn'] },
  { id: 'ledger', title: 'Xem sổ vàng', tourId: 'gold-ledger', events: ['visit:/gold-ledger'] },
];

/** Quyền cần có để thấy checklist người mới (chủ tiệm). */
export const CHECKLIST_PERM = 'settings.manage';
