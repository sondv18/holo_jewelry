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

const customers: TourDef = {
  id: 'customers',
  title: 'Khách hàng và công nợ',
  screen: 'Khách hàng',
  summary: 'Tìm khách, xem sổ công nợ và lịch sử mua, thu nợ, thêm khách mới.',
  routes: ['/customers'],
  perms: ['customers.read'],
  steps: [
    {
      target: 'customers-filter',
      route: '/customers',
      title: 'Tìm khách',
      body: 'Gõ tên, số điện thoại hoặc mã khách (không cần dấu). Đánh dấu "Chỉ khách đang nợ" để xem ai còn nợ tiền phụ kiện, dịch vụ.',
      side: 'bottom',
    },
    {
      target: 'customers-add',
      optional: true,
      title: 'Thêm khách',
      body: 'Tên, số điện thoại, địa chỉ, nhóm giá; quản lý đặt được hạn mức nợ và nợ đầu kỳ. Ở Quầy vàng, khách bán lại vàng cũng cần tên và số điện thoại.',
      side: 'bottom',
    },
    {
      target: 'customers-list',
      title: 'Danh sách khách',
      body: 'Mỗi dòng có nhóm giá, hạn mức nợ và số đang nợ. Bấm một khách để xem chi tiết; hướng dẫn tự đi tiếp khi chi tiết mở ra.',
      side: 'top',
      advanceWhen: { appear: 'customer-detail' },
    },
    {
      target: 'customer-detail',
      optional: true,
      title: 'Sổ công nợ và thu nợ',
      body: 'Số đang nợ, hạn mức, sổ công nợ từng lần phát sinh và lịch sử mua hàng. Khách trả nợ thì bấm "Thu nợ" và in phiếu thu.',
      side: 'bottom',
    },
  ],
};

const accessoryPos: TourDef = {
  id: 'pos',
  title: 'Bán phụ kiện',
  screen: 'Bán phụ kiện',
  summary: 'Bán phụ kiện, dịch vụ theo số lượng: tìm hàng, giỏ, khách, thanh toán, in lại.',
  routes: ['/pos'],
  perms: ['sales.create'],
  steps: [
    {
      target: 'pos-open-shift',
      route: '/pos',
      optional: true,
      title: 'Mở ca trước khi bán',
      body: 'Nhập tiền mặt đang có trong két rồi bấm "Mở ca". Hướng dẫn sẽ tự đi tiếp khi ca đã mở.',
      advanceWhen: { appear: 'pos-search' },
    },
    {
      target: 'pos-search',
      route: '/pos',
      title: 'Tìm phụ kiện (F3)',
      body: 'Màn này dành cho hàng bán theo số lượng: hộp quà, dây, túi, dịch vụ làm sạch... Món vàng có mã tem thì bán ở Quầy vàng. Quét mã vạch hoặc gõ tên rồi Enter.',
      side: 'bottom',
    },
    {
      target: 'pos-cart',
      title: 'Giỏ hàng',
      body: 'Sửa số lượng (+/-), bấm vào đơn giá để giảm giá hoặc sửa giá dòng. F2 tạo đơn mới khi cần phục vụ hai khách cùng lúc.',
      side: 'top',
    },
    {
      target: 'pos-customer',
      title: 'Chọn khách (F4)',
      body: 'Gắn khách để bán giá sỉ hoặc ghi nợ. Không chọn = khách lẻ.',
      side: 'left',
    },
    {
      target: 'pos-pay',
      title: 'Thanh toán (F9)',
      body: 'Tiền mặt (tự tính tiền thừa), chuyển khoản, thẻ, kết hợp hoặc ghi nợ. Thanh toán xong hóa đơn được in.',
      side: 'top',
    },
    {
      target: 'pos-reprint',
      title: 'In lại đơn trước (F10)',
      body: 'Khách cần thêm một bản hóa đơn? Bấm đây hoặc F10.',
      side: 'top',
    },
  ],
};

const accessorySales: TourDef = {
  id: 'sales',
  title: 'Đơn phụ kiện',
  screen: 'Đơn phụ kiện',
  summary: 'Tra cứu đơn phụ kiện đã bán, in lại, hủy đơn.',
  routes: ['/sales'],
  perms: ['sales.create'],
  steps: [
    {
      target: 'sales-filter',
      route: '/sales',
      title: 'Tìm đơn',
      body: 'Chọn khoảng ngày, gõ số phiếu, tên hoặc số điện thoại khách; lọc đơn hoàn thành hoặc đã hủy. Giao dịch vàng xem ở màn Giao dịch vàng.',
      side: 'bottom',
    },
    {
      target: 'sales-list',
      title: 'Danh sách đơn',
      body: 'Thời gian, khách, thu ngân, tiền ghi nợ và tổng tiền. Bấm một đơn để xem chi tiết; hướng dẫn tự đi tiếp khi chi tiết mở ra.',
      side: 'top',
      advanceWhen: { appear: 'sale-detail' },
    },
    {
      target: 'sale-detail',
      optional: true,
      title: 'In lại hoặc hủy đơn',
      body: 'Xem từng dòng hàng và cách thanh toán. "In lại" in thêm hóa đơn; "Hủy đơn" cần lý do, hàng được hoàn về kho.',
      side: 'bottom',
    },
  ],
};

const accessoryProducts: TourDef = {
  id: 'products',
  title: 'Sản phẩm phụ kiện',
  screen: 'Sản phẩm',
  summary: 'Phụ kiện, dịch vụ bán theo số lượng: danh mục, đơn vị, mã vạch, nhập từ Excel.',
  routes: ['/products'],
  perms: ['products.write'],
  steps: [
    {
      target: 'products-tabs',
      route: '/products',
      title: 'Sản phẩm, danh mục, đơn vị',
      body: 'Nơi quản lý hàng bán theo số lượng (hộp, túi, dây, dịch vụ). Món vàng, trang sức có mã tem riêng thì nhập ở Kho trang sức.',
      side: 'bottom',
    },
    {
      target: 'products-filter',
      title: 'Tìm và lọc',
      body: 'Gõ tên (không dấu), mã hàng hoặc quét mã vạch; lọc theo danh mục, đang bán hoặc ngừng bán.',
      side: 'bottom',
    },
    {
      target: 'products-import',
      title: 'Nhập nhiều sản phẩm từ Excel',
      body: 'Tải file mẫu, điền danh sách hàng, xem trước rồi nhập một lần.',
      side: 'bottom',
    },
    {
      target: 'products-add',
      title: 'Thêm sản phẩm',
      body: 'Bấm "Thêm sản phẩm" để mở form. Hướng dẫn sẽ tự đi tiếp khi form hiện ra.',
      side: 'bottom',
      advanceWhen: { appear: 'product-form' },
    },
    {
      target: 'product-form',
      optional: true,
      title: 'Thông tin sản phẩm',
      body: 'Nhập tên, đơn vị cơ bản và giá bán lẻ. Có thể thêm đơn vị quy đổi (Chục = 10 Cái), mỗi đơn vị một mã vạch, giá sỉ. Bấm Lưu khi xong.',
      side: 'top',
    },
  ],
};

const accessoryReceipts: TourDef = {
  id: 'receipts',
  title: 'Nhập hàng phụ kiện',
  screen: 'Nhập hàng',
  summary: 'Tạo phiếu nhập phụ kiện từ nhà cung cấp, xác nhận nhập kho, in tem.',
  routes: ['/receipts'],
  perms: ['inventory.receive'],
  steps: [
    {
      target: 'receipts-filter',
      route: '/receipts',
      title: 'Lọc phiếu nhập',
      body: 'Xem phiếu nháp, đã nhập kho hoặc đã hủy. Phiếu này chỉ cho phụ kiện; món vàng nhập ở Kho trang sức.',
      side: 'bottom',
    },
    {
      target: 'receipts-list',
      optional: true,
      title: 'Danh sách phiếu nhập',
      body: 'Phiếu nháp sửa tiếp được; phiếu đã nhập kho không sửa, chỉ hủy (tồn kho được trả lại). Phiếu đã nhập có nút in tem mã vạch.',
      side: 'top',
    },
    {
      target: 'receipts-new',
      title: 'Tạo phiếu nhập',
      body: 'Bấm "Tạo phiếu nhập" để mở phiếu. Hướng dẫn sẽ tự đi tiếp khi phiếu hiện ra.',
      side: 'bottom',
      advanceWhen: { appear: 'receipt-form' },
    },
    {
      target: 'receipt-form',
      optional: true,
      title: 'Điền phiếu nhập',
      body: 'Chọn nhà cung cấp, thêm hàng, số lượng, giá nhập. "Lưu nháp" để làm tiếp sau; "Xác nhận nhập kho" cộng tồn và tính lại giá vốn bình quân.',
      side: 'top',
    },
  ],
};

const accessoryInventory: TourDef = {
  id: 'inventory',
  title: 'Tồn kho phụ kiện',
  screen: 'Tồn kho',
  summary: 'Tồn phụ kiện theo giá vốn, hàng sắp hết, thẻ kho.',
  routes: ['/inventory'],
  perms: ['inventory.read'],
  steps: [
    {
      target: 'inventory-stats',
      route: '/inventory',
      title: 'Tồn kho phụ kiện',
      body: 'Số mặt hàng, giá trị tồn theo giá vốn bình quân và số hàng đã hết hoặc âm. Tồn vàng theo trọng lượng xem ở Sổ vàng & báo cáo.',
      side: 'bottom',
    },
    {
      target: 'inventory-filter',
      title: 'Hàng sắp hết',
      body: 'Tìm theo tên, lọc danh mục; đánh dấu "Chỉ hàng hết / âm" để biết cần nhập gì.',
      side: 'bottom',
    },
    {
      target: 'inventory-list',
      optional: true,
      title: 'Thẻ kho',
      body: 'Bấm một dòng để xem thẻ kho: từng lần nhập, bán, kiểm kê, điều chỉnh. Nút Xuất Excel ở trên tải cả bảng tồn.',
      side: 'top',
    },
  ],
};

const accessoryReports: TourDef = {
  id: 'reports',
  title: 'Báo cáo bán phụ kiện',
  screen: 'Báo cáo',
  summary: 'Doanh thu, lãi gộp phụ kiện, công nợ khách, đơn hủy; xuất Excel.',
  routes: ['/reports'],
  perms: ['reports.view'],
  steps: [
    {
      target: 'reports-tabs',
      route: '/reports',
      title: 'Các loại báo cáo',
      body: 'Doanh thu và lãi gộp của phụ kiện, dịch vụ; công nợ khách hàng; đơn hủy. Số liệu vàng (tồn, sổ vàng, lãi gộp theo tuổi vàng) ở Sổ vàng & báo cáo.',
      side: 'bottom',
    },
    {
      target: 'reports-filter',
      optional: true,
      title: 'Khoảng ngày và cách nhóm',
      body: 'Chọn hôm nay, tuần, tháng hoặc khoảng tùy ý; nhóm theo ngày, sản phẩm, danh mục, thu ngân hoặc hình thức thanh toán.',
      side: 'bottom',
    },
    {
      target: 'reports-stats',
      optional: true,
      title: 'Số liệu tổng',
      body: 'Doanh thu thuần, lãi gộp, bán ghi nợ và đơn hủy trong khoảng đã chọn.',
      side: 'bottom',
    },
    {
      target: 'reports-export',
      title: 'Xuất Excel / CSV',
      body: 'Tải báo cáo về máy để gửi kế toán hoặc lưu trữ.',
      side: 'left',
    },
  ],
};

export const TOURS: TourDef[] = [
  welcome,
  storeInfo,
  goldPrices,
  items,
  counter,
  txns,
  customers,
  goldLedger,
  goldCounts,
  printing,
  accessoryProducts,
  accessoryReceipts,
  accessoryInventory,
  accessoryPos,
  accessorySales,
  accessoryReports,
];

/**
 * Hành trình đầy đủ: đi liền mạch qua các màn theo thứ tự nghiệp vụ tiệm vàng
 * (cài đặt tiệm → bảng giá vàng → nhập món vào kho → quầy bán / mua lại / đổi → tra giao dịch → khách hàng → sổ vàng → kiểm kê).
 * Các màn phụ kiện (Bán phụ kiện, Đơn phụ kiện, Sản phẩm, Nhập hàng, Tồn kho, Báo cáo) có tour riêng qua nút ❓, không nằm trong hành trình.
 * Màn người dùng không có quyền thì tự bỏ qua (thu ngân: Tổng quan → Quầy vàng → Giao dịch vàng → Khách hàng → Sổ vàng).
 */
export const FULL_JOURNEY: JourneyDef = {
  id: 'journey-full',
  title: 'Hướng dẫn đầy đủ',
  summary: 'Đi lần lượt qua các màn chính, từ cài đặt tiệm, bảng giá vàng, kho trang sức tới quầy vàng và sổ vàng.',
  tourIds: ['welcome', 'store-info', 'gold-prices', 'items', 'counter', 'txns', 'customers', 'gold-ledger', 'gold-counts'],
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
