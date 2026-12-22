// SPDX-License-Identifier: GPL-3.0-or-later
// Bản dịch tiếng Anh của module Hướng dẫn. Khóa = câu tiếng Việt gốc (như packages/shared/src/i18n/en).
// Để riêng trong module để chép sang app HOLO khác chỉ cần chép cả thư mục onboarding/.
const en: Record<string, string> = {
  // Giao diện chung
  'Hướng dẫn': 'Guide',
  'Hướng dẫn màn này': 'Guide for this screen',
  'Tiếp': 'Next',
  'Trước': 'Back',
  'Xong': 'Done',
  'Đóng': 'Close',
  'Bước {current}/{total}': 'Step {current}/{total}',
  'Xem': 'Start',
  'Xem lại': 'Replay',
  'Đã xem': 'Viewed',
  'Có cập nhật': 'Updated',
  'Mới': 'New',
  'Tất cả hướng dẫn': 'All guides',
  'Hướng dẫn từng bước': 'Step-by-step guides',
  'Bấm "Xem" để được chỉ từng bước ngay trên màn hình. Chỉ liệt kê các màn tài khoản của bạn được dùng.':
    'Click "Start" for an on-screen walkthrough. Only screens your account can use are listed.',
  'Hiện lại hướng dẫn cho người mới': 'Show beginner guides again',
  'Đã bật lại hướng dẫn cho người mới.': 'Beginner guides are back on.',
  'Bật hướng dẫn và mẹo trên màn hình': 'Show on-screen guides and tips',
  'Tắt thì không tự hiện hướng dẫn, ẩn nút ❓ và danh sách việc cần làm. Lưu riêng trên máy này cho tài khoản của bạn.':
    'When off, guides no longer start on their own and the ❓ button and to-do list are hidden. Saved on this device for your account.',
  'Hướng dẫn đang tắt. Bật lại để dùng nút ❓ và danh sách việc cần làm.': 'Guides are turned off. Turn them on to use the ❓ button and the to-do list.',
  'Hướng dẫn đã bị tắt khi đóng gói phần mềm.': 'Guides were disabled when this build was made.',
  'Hướng dẫn nhanh (văn bản)': 'Quick guide (text)',
  'Bản hướng dẫn dạng chữ hiện có bằng tiếng Việt.': 'The text guide is currently available in Vietnamese only.',
  'Không mở được hướng dẫn trên màn này.': 'Could not open the guide on this screen.',
  'Màn này chưa có hướng dẫn từng bước. Xem tất cả hướng dẫn?': 'This screen has no walkthrough yet. See all guides?',
  // Checklist
  'Việc cần làm để bắt đầu': 'Getting started',
  'Bấm một việc để được hướng dẫn từng bước.': 'Click a task for a step-by-step walkthrough.',
  '{done}/{total} việc': '{done}/{total} tasks',
  'Thu gọn': 'Collapse',
  'Mở rộng': 'Expand',
  'Ẩn': 'Hide',
  'Hiện danh sách việc cần làm': 'Show the to-do list',
  'Đã ẩn danh sách việc cần làm. Mở lại ở trang Hướng dẫn.': 'To-do list hidden. Reopen it from the Guide page.',
  'Tuyệt vời! Bạn đã hoàn thành các bước bắt đầu.': 'Great! You have finished getting started.',
  'Điền thông tin tiệm': 'Fill in shop details',
  'Cập nhật bảng giá vàng': 'Update the gold price board',
  'Nhập món trang sức đầu tiên': 'Add your first jewelry item',
  'Chốt giao dịch đầu tiên ở quầy': 'Complete your first counter transaction',
  'In phiếu giao dịch': 'Print a transaction slip',
  'Xem sổ vàng': 'View the gold ledger',
  // Tour: Chào mừng
  'Chào mừng đến HOLO Jewelry': 'Welcome to HOLO Jewelry',
  'Làm quen menu, quầy vàng, giá vàng hiện hành và danh sách việc cần làm.': 'Get to know the menu, the gold counter, current gold prices and the to-do list.',
  'Hướng dẫn sẽ đi lần lượt qua các màn chính của tiệm vàng. Bấm "Tiếp" để xem, "Bỏ qua" để dừng; mở lại và tiếp tục bất cứ lúc nào ở mục Hướng dẫn.':
    'This guide walks through the main screens of your jewelry shop. Click "Next" to continue or "Skip" to stop; reopen and continue any time from the Guide page.',
  'Menu chính': 'Main menu',
  'Các màn được chia theo nhóm: Quầy vàng, Kho vàng, Phụ kiện & dịch vụ, Quản trị. Bạn chỉ thấy các màn mà tài khoản được phép dùng.':
    'Screens are grouped: Gold counter, Gold stock, Accessories & services, Administration. You only see the screens your account may use.',
  'Quầy vàng (F1)': 'Gold counter (F1)',
  'Bấm đây hoặc phím F1 ở bất kỳ đâu để vào quầy: bán, mua lại, đổi vàng trên một màn hình.':
    'Click here or press F1 anywhere to open the counter: sell, buy back and exchange gold on one screen.',
  'Giá vàng và doanh thu hôm nay': "Gold prices and today's revenue",
  'Giá mua vào / bán ra hiện hành theo từng tuổi vàng, doanh thu bán vàng, vàng bán ra và mua vào trong ngày.':
    "Current buy / sell prices for each gold purity, today's gold sales revenue, and gold sold and bought back today.",
  'Danh sách 6 việc tự đánh dấu khi bạn làm xong (tính từ dữ liệu của tiệm). Bấm một việc để được hướng dẫn từng bước.':
    "6 tasks that tick themselves off when done (based on your shop's data). Click a task for a step-by-step walkthrough.",
  'Cần trợ giúp?': 'Need help?',
  'Nút ❓ ở góc màn hình mở hướng dẫn từ màn đang xem đến hết, hoặc chỉ màn đó. Trang Hướng dẫn trong menu cho xem lại toàn bộ hoặc tiếp tục từ chỗ dừng.':
    'The ❓ button in the corner runs the guide from the current screen to the end, or just this screen. The Guide page in the menu replays everything or continues where you left off.',
  // Tour: Thông tin tiệm
  'Thông tin tiệm': 'Shop details',
  'Cài đặt tiệm': 'Shop settings',
  'Tên, số điện thoại, địa chỉ in trên phiếu giao dịch.': 'Name, phone and address printed on transaction slips.',
  'Điền số điện thoại, địa chỉ, mã số thuế và lời chào cuối phiếu. Các thông tin này được in trên phiếu bán, mua lại, đổi vàng.':
    'Enter the phone number, address, tax code and footer message. They are printed on sale, buy-back and exchange slips.',
  'Lưu cài đặt': 'Save settings',
  'Bấm "Lưu cài đặt" sau khi sửa. Việc này trong danh sách tự đánh dấu xong khi đã có số điện thoại hoặc địa chỉ.':
    'Click "Save settings" after editing. This task ticks itself off once a phone number or address is set.',
  // Tour: Bảng giá vàng
  'Bảng giá vàng': 'Gold price board',
  'Cập nhật giá mua vào / bán ra theo tuổi vàng, lịch sử giá, màn hình bảng giá cho khách.':
    'Update buy / sell prices by gold purity, price history, and a price display for customers.',
  'Giá hiện hành': 'Current prices',
  'Giá mua vào và bán ra theo một chỉ cho từng tuổi vàng. Giá do tiệm tự nhập; quầy luôn tính theo giá đang hiệu lực.':
    'Buy and sell price per chỉ for each gold purity. Prices are entered by the shop; the counter always uses the price in effect.',
  'Cập nhật giá': 'Update prices',
  'Nhập giá mới cho các tuổi vàng một lần. Có thể hẹn giờ hiệu lực; mọi lần đổi giá đều được lưu lịch sử.':
    'Enter new prices for all purities at once. You can schedule when they take effect; every change is kept in the history.',
  'Màn hình bảng giá': 'Price display',
  'Mở bảng giá chữ to, toàn màn hình để treo TV hoặc màn hình phụ cho khách xem.':
    'Open a large-text, full-screen price board for a TV or second screen facing customers.',
  'Lịch sử giá và tuổi vàng': 'Price history and gold purities',
  'Xem lại giá theo ngày, xuất Excel; thêm hoặc sửa tuổi vàng (hàm lượng, tỷ lệ hao hụt khi mua lại).':
    'Review prices by date and export to Excel; add or edit gold purities (fineness, buy-back loss rate).',
  // Tour: Kho trang sức
  'Kho trang sức': 'Jewelry stock',
  'Nhập món theo mã, trọng lượng tổng / đá / vàng, tiền công, in tem.': 'Add items by code, gross / stone / gold weight, labour charge, print tags.',
  'Tìm và lọc': 'Search and filter',
  'Gõ mã tem hoặc tên món; lọc theo trạng thái (trong kho, đã bán...), tuổi vàng và loại.':
    'Type a tag code or item name; filter by status (in stock, sold...), gold purity and type.',
  'Danh sách món': 'Item list',
  'Mỗi món một mã. Giá bán hiện tại tự tính: vàng × giá bán ra + tiền công + tiền đá. Đánh dấu nhiều món để in tem; bấm một dòng để xem, sửa hoặc xuất món.':
    'Every item has its own code. The current selling price is computed: gold × sell price + labour + stones. Tick several items to print tags; click a row to view, edit or remove an item.',
  'Nhập món mới': 'Add new item',
  'Bấm "Nhập món mới" để mở form. Hướng dẫn sẽ tự đi tiếp khi form hiện ra.': 'Click "Add new item" to open the form. The guide continues once the form appears.',
  'Thông tin món': 'Item details',
  'Nhập tên, loại, tuổi vàng, trọng lượng tổng và đá (chỉ, phân, ly hoặc gram), tiền công, giá vốn. Mã để trống thì tự sinh. Bấm Lưu khi xong.':
    'Enter the name, type, gold purity, gross and stone weight (chỉ, phân, ly or grams), labour charge and cost. Leave the code empty to generate one. Click Save when done.',
  // Tour: Quầy vàng
  'Quầy vàng': 'Gold counter',
  'Bán, mua lại, đổi vàng trên một màn hình; chốt giao dịch và in phiếu.': 'Sell, buy back and exchange gold on one screen; complete and print the slip.',
  'Mở ca trước khi giao dịch': 'Open a shift first',
  'Chưa mở ca thì chưa chốt được giao dịch. Bấm "Mở ca", nhập tiền mặt đầu ca, rồi quay lại Quầy vàng.':
    'Transactions cannot be completed without an open shift. Click "Open shift", enter the opening cash, then come back to the Gold counter.',
  'Bán ra: quét mã tem': 'Sell: scan the tag',
  'Quét hoặc gõ mã tem rồi Enter để thêm món. Giá khóa theo bảng giá lúc chốt; giá vừa đổi thì quầy báo ngay.':
    'Scan or type a tag code and press Enter to add the item. The price is locked from the price board when you complete; if prices just changed, the counter tells you.',
  'Mua lại vàng của khách': "Buy back customers' gold",
  'Thêm món mua lại: tuổi vàng, trọng lượng, hao hụt tự trừ theo tuổi vàng. Có cả món bán và món mua lại là giao dịch đổi, tự tính chênh lệch.':
    'Add a buy-back item: gold purity and weight; the loss is deducted by purity. Selling and buying back together is an exchange, and the difference is computed.',
  'Khách hàng': 'Customer',
  'Tên và số điện thoại khách. Khi mua lại vàng thì bắt buộc, kèm ghi chú giấy tờ người bán.':
    "Customer name and phone. Required when buying back gold, together with a note on the seller's documents.",
  'Thanh toán và chốt': 'Payment and completion',
  'Giảm giá chỉ trên tiền công + đá. Chọn tiền mặt, chuyển khoản hoặc thẻ, bấm "Chốt giao dịch" rồi in phiếu.':
    'Discounts apply only to labour + stones. Choose cash, bank transfer or card, click "Complete transaction", then print the slip.',
  // Tour: Giao dịch vàng
  'Giao dịch vàng': 'Gold transactions',
  'Tra cứu phiếu bán, mua lại, đổi; in lại, hủy có lý do.': 'Look up sale, buy-back and exchange slips; reprint, or void with a reason.',
  'Tìm giao dịch': 'Find transactions',
  'Chọn khoảng ngày, gõ số phiếu, tên khách, số điện thoại hoặc mã món; lọc bán / mua lại / đổi.':
    'Pick a date range, type a slip number, customer name, phone or item code; filter sale / buy-back / exchange.',
  'Xem, in lại, hủy': 'View, reprint, void',
  'Bấm một phiếu để xem chi tiết từng món, in lại phiếu, hoặc hủy (cần lý do, ghi nhật ký).':
    'Click a slip to see each item, reprint it, or void it (a reason is required and logged).',
  // Tour: Sổ vàng
  'Sổ vàng và báo cáo': 'Gold ledger and reports',
  'Sổ vàng & báo cáo': 'Gold ledger & reports',
  'Tồn vàng theo tuổi vàng, sổ nhập / xuất theo trọng lượng, lãi gộp.': 'Gold stock by purity, in / out ledger by weight, gross profit.',
  'Tồn kho, sổ vàng, lãi gộp': 'Stock, ledger, gross profit',
  'Tồn kho vàng theo tuổi vàng; sổ vàng ghi mọi lần nhập, bán, mua lại, xuất theo trọng lượng; lãi gộp từng tuổi vàng (chủ, quản lý).':
    'Gold stock by purity; the ledger records every receipt, sale, buy-back and removal by weight; gross profit per purity (owner, manager).',
  'Số liệu': 'Figures',
  'Số món, tổng trọng lượng vàng, giá trị theo giá mua vào và giá bán. Ở thẻ sổ vàng và lãi gộp chọn khoảng ngày, xuất Excel.':
    'Item count, total gold weight, value at buy and sell prices. On the ledger and profit tabs, pick a date range and export to Excel.',
  // Tour: Kiểm kê vàng
  'Kiểm kê vàng': 'Gold stocktake',
  'Quét từng món, cân lại, chốt lệch vào sổ vàng.': 'Scan each item, reweigh, post differences to the gold ledger.',
  'Tạo phiếu kiểm kê': 'Create a stocktake',
  'Tạo phiếu rồi quét mã từng món đang có trong tủ, cân lại nếu cần. Món thiếu, lệch trọng lượng hiện rõ; người có quyền chốt thì lệch được ghi vào sổ vàng.':
    'Create a stocktake and scan every item in the display case, reweighing if needed. Missing items and weight differences are highlighted; when someone with permission confirms, differences are posted to the gold ledger.',
  // Tour: In phiếu
  'Khổ giấy, in im lặng, in lại phiếu đã chốt.': 'Paper size, silent printing, reprinting completed slips.',
  'Cài đặt in': 'Print settings',
  'Chọn khổ giấy 80 mm hoặc 58 mm. Bật "In im lặng" để in thẳng ra máy in mặc định, không hiện hộp thoại.':
    'Choose 80 mm or 58 mm paper. Turn on "Silent printing" to print straight to the default printer without a dialog.',
  'In lại phiếu': 'Reprint a slip',
  'Bấm vào một giao dịch để xem chi tiết và in lại phiếu.': 'Click a transaction to see its details and reprint the slip.',
  'Có gì mới': "What's new",
  // Tour: Khách hàng và các màn phụ kiện
  'Khách hàng và công nợ': 'Customers and debts',
  'Tìm khách, xem sổ công nợ và lịch sử mua, thu nợ, thêm khách mới.':
    'Find customers, view the debt ledger and purchase history, collect debts, add new customers.',
  'Tìm khách': 'Find a customer',
  'Gõ tên, số điện thoại hoặc mã khách (không cần dấu). Đánh dấu "Chỉ khách đang nợ" để xem ai còn nợ tiền phụ kiện, dịch vụ.':
    'Type a name, phone number or customer code (accents optional). Tick "Only customers with debt" to see who still owes for accessories or services.',
  'Danh sách khách': 'Customer list',
  'Mỗi dòng có nhóm giá, hạn mức nợ và số đang nợ. Bấm một khách để xem chi tiết; hướng dẫn tự đi tiếp khi chi tiết mở ra.':
    'Each row shows the price group, credit limit and current debt. Click a customer to see details; the guide moves on when they open.',
  'Sổ công nợ và thu nợ': 'Debt ledger and collection',
  'Số đang nợ, hạn mức, sổ công nợ từng lần phát sinh và lịch sử mua hàng. Khách trả nợ thì bấm "Thu nợ" và in phiếu thu.':
    'Current debt, credit limit, every ledger entry and the purchase history. When the customer pays, click "Collect debt" and print the receipt.',
  'Thêm khách': 'Add customer',
  'Tên, số điện thoại, địa chỉ, nhóm giá; quản lý đặt được hạn mức nợ và nợ đầu kỳ. Ở Quầy vàng, khách bán lại vàng cũng cần tên và số điện thoại.':
    'Name, phone, address, price group; managers can set a credit limit and opening debt. At the gold counter, customers selling gold back also need a name and phone number.',
  'Bán phụ kiện': 'Accessory sales',
  'Bán phụ kiện, dịch vụ theo số lượng: tìm hàng, giỏ, khách, thanh toán, in lại.':
    'Sell accessories and services by quantity: find items, cart, customer, payment, reprint.',
  'Mở ca trước khi bán': 'Open a shift before selling',
  'Nhập tiền mặt đang có trong két rồi bấm "Mở ca". Hướng dẫn sẽ tự đi tiếp khi ca đã mở.':
    'Enter the cash currently in the drawer and click "Open shift". The guide moves on once the shift is open.',
  'Tìm phụ kiện (F3)': 'Find accessories (F3)',
  'Màn này dành cho hàng bán theo số lượng: hộp quà, dây, túi, dịch vụ làm sạch... Món vàng có mã tem thì bán ở Quầy vàng. Quét mã vạch hoặc gõ tên rồi Enter.':
    'This screen is for items sold by quantity: gift boxes, chains, bags, cleaning services... Tagged gold items are sold at the gold counter. Scan a barcode or type a name, then press Enter.',
  'Giỏ hàng': 'Cart',
  'Sửa số lượng (+/-), bấm vào đơn giá để giảm giá hoặc sửa giá dòng. F2 tạo đơn mới khi cần phục vụ hai khách cùng lúc.':
    'Change quantities (+/-), click a unit price to discount or change it. F2 opens a new order when serving two customers at once.',
  'Chọn khách (F4)': 'Choose customer (F4)',
  'Gắn khách để bán giá sỉ hoặc ghi nợ. Không chọn = khách lẻ.':
    'Attach a customer to sell at wholesale price or on credit. None = walk-in customer.',
  'Thanh toán (F9)': 'Payment (F9)',
  'Tiền mặt (tự tính tiền thừa), chuyển khoản, thẻ, kết hợp hoặc ghi nợ. Thanh toán xong hóa đơn được in.':
    'Cash (change is calculated), bank transfer, card, split or on credit. The receipt prints after payment.',
  'In lại đơn trước (F10)': 'Reprint the last order (F10)',
  'Khách cần thêm một bản hóa đơn? Bấm đây hoặc F10.':
    'Customer needs another copy of the receipt? Click here or press F10.',
  'Đơn phụ kiện': 'Accessory orders',
  'Tra cứu đơn phụ kiện đã bán, in lại, hủy đơn.': 'Look up accessory orders, reprint, void.',
  'Tìm đơn': 'Find an order',
  'Chọn khoảng ngày, gõ số phiếu, tên hoặc số điện thoại khách; lọc đơn hoàn thành hoặc đã hủy. Giao dịch vàng xem ở màn Giao dịch vàng.':
    'Pick a date range, type the order number, customer name or phone; filter completed or voided orders. Gold transactions are on the Gold transactions screen.',
  'Danh sách đơn': 'Order list',
  'Thời gian, khách, thu ngân, tiền ghi nợ và tổng tiền. Bấm một đơn để xem chi tiết; hướng dẫn tự đi tiếp khi chi tiết mở ra.':
    'Time, customer, cashier, amount on credit and total. Click an order to see details; the guide moves on when they open.',
  'In lại hoặc hủy đơn': 'Reprint or void',
  'Xem từng dòng hàng và cách thanh toán. "In lại" in thêm hóa đơn; "Hủy đơn" cần lý do, hàng được hoàn về kho.':
    'See each line and how it was paid. "Reprint" prints another copy; "Void" needs a reason and returns the goods to stock.',
  'Sản phẩm phụ kiện': 'Accessory products',
  'Sản phẩm': 'Products',
  'Phụ kiện, dịch vụ bán theo số lượng: danh mục, đơn vị, mã vạch, nhập từ Excel.':
    'Accessories and services sold by quantity: categories, units, barcodes, Excel import.',
  'Sản phẩm, danh mục, đơn vị': 'Products, categories, units',
  'Nơi quản lý hàng bán theo số lượng (hộp, túi, dây, dịch vụ). Món vàng, trang sức có mã tem riêng thì nhập ở Kho trang sức.':
    'Manage items sold by quantity (boxes, bags, chains, services). Gold and jewelry pieces with their own tag go in Jewelry stock.',
  'Gõ tên (không dấu), mã hàng hoặc quét mã vạch; lọc theo danh mục, đang bán hoặc ngừng bán.':
    'Type a name (accents optional), item code or scan a barcode; filter by category, active or discontinued.',
  'Nhập nhiều sản phẩm từ Excel': 'Import many products from Excel',
  'Tải file mẫu, điền danh sách hàng, xem trước rồi nhập một lần.':
    'Download the template, fill in your items, preview, then import in one go.',
  'Thêm sản phẩm': 'Add product',
  'Bấm "Thêm sản phẩm" để mở form. Hướng dẫn sẽ tự đi tiếp khi form hiện ra.':
    'Click "Add product" to open the form. The guide moves on when the form appears.',
  'Thông tin sản phẩm': 'Product details',
  'Nhập tên, đơn vị cơ bản và giá bán lẻ. Có thể thêm đơn vị quy đổi (Chục = 10 Cái), mỗi đơn vị một mã vạch, giá sỉ. Bấm Lưu khi xong.':
    'Enter the name, base unit and retail price. You can add conversion units (Ten = 10 Pieces), a barcode per unit and a wholesale price. Click Save when done.',
  'Nhập hàng phụ kiện': 'Accessory receiving',
  'Nhập hàng': 'Receiving',
  'Tạo phiếu nhập phụ kiện từ nhà cung cấp, xác nhận nhập kho, in tem.':
    'Create accessory receipts from suppliers, confirm into stock, print labels.',
  'Lọc phiếu nhập': 'Filter receipts',
  'Xem phiếu nháp, đã nhập kho hoặc đã hủy. Phiếu này chỉ cho phụ kiện; món vàng nhập ở Kho trang sức.':
    'Show draft, received or cancelled receipts. These are for accessories only; gold items are added in Jewelry stock.',
  'Danh sách phiếu nhập': 'Receipt list',
  'Phiếu nháp sửa tiếp được; phiếu đã nhập kho không sửa, chỉ hủy (tồn kho được trả lại). Phiếu đã nhập có nút in tem mã vạch.':
    'Drafts can still be edited; received receipts cannot, only cancelled (stock is reversed). Received receipts have a button to print barcode labels.',
  'Tạo phiếu nhập': 'Create receipt',
  'Bấm "Tạo phiếu nhập" để mở phiếu. Hướng dẫn sẽ tự đi tiếp khi phiếu hiện ra.':
    'Click "Create receipt" to open one. The guide moves on when it appears.',
  'Điền phiếu nhập': 'Fill in the receipt',
  'Chọn nhà cung cấp, thêm hàng, số lượng, giá nhập. "Lưu nháp" để làm tiếp sau; "Xác nhận nhập kho" cộng tồn và tính lại giá vốn bình quân.':
    'Choose the supplier, add items, quantities and cost prices. "Save draft" to finish later; "Confirm receipt" adds stock and recalculates the average cost.',
  'Tồn kho phụ kiện': 'Accessory stock',
  'Tồn kho': 'Stock',
  'Tồn phụ kiện theo giá vốn, hàng sắp hết, thẻ kho.':
    'Accessory stock at cost, items running low, stock cards.',
  'Số mặt hàng, giá trị tồn theo giá vốn bình quân và số hàng đã hết hoặc âm. Tồn vàng theo trọng lượng xem ở Sổ vàng & báo cáo.':
    'Number of items, stock value at average cost and items out of stock or negative. Gold stock by weight is in Gold ledger & reports.',
  'Hàng sắp hết': 'Running low',
  'Tìm theo tên, lọc danh mục; đánh dấu "Chỉ hàng hết / âm" để biết cần nhập gì.':
    'Search by name, filter by category; tick "Only out of stock / negative" to see what to reorder.',
  'Thẻ kho': 'Stock card',
  'Bấm một dòng để xem thẻ kho: từng lần nhập, bán, kiểm kê, điều chỉnh. Nút Xuất Excel ở trên tải cả bảng tồn.':
    'Click a row to see its stock card: every receipt, sale, stocktake and adjustment. The Export Excel button above downloads the whole stock table.',
  'Báo cáo bán phụ kiện': 'Accessory sales reports',
  'Báo cáo': 'Reports',
  'Doanh thu, lãi gộp phụ kiện, công nợ khách, đơn hủy; xuất Excel.':
    'Accessory revenue and gross profit, customer debts, voided orders; Excel export.',
  'Các loại báo cáo': 'Report types',
  'Doanh thu và lãi gộp của phụ kiện, dịch vụ; công nợ khách hàng; đơn hủy. Số liệu vàng (tồn, sổ vàng, lãi gộp theo tuổi vàng) ở Sổ vàng & báo cáo.':
    'Revenue and gross profit for accessories and services; customer debts; voided orders. Gold figures (stock, ledger, profit by purity) are in Gold ledger & reports.',
  'Khoảng ngày và cách nhóm': 'Date range and grouping',
  'Chọn hôm nay, tuần, tháng hoặc khoảng tùy ý; nhóm theo ngày, sản phẩm, danh mục, thu ngân hoặc hình thức thanh toán.':
    'Choose today, this week, this month or a custom range; group by day, product, category, cashier or payment method.',
  'Số liệu tổng': 'Totals',
  'Doanh thu thuần, lãi gộp, bán ghi nợ và đơn hủy trong khoảng đã chọn.':
    'Net revenue, gross profit, credit sales and voided orders in the chosen range.',
  'Xuất Excel / CSV': 'Export to Excel / CSV',
  'Tải báo cáo về máy để gửi kế toán hoặc lưu trữ.':
    'Download the report to send to your accountant or keep on file.',
  // Hành trình
  'Hướng dẫn đầy đủ': 'Complete walkthrough',
  'Đi lần lượt qua các màn chính, từ cài đặt tiệm, bảng giá vàng, kho trang sức tới quầy vàng và sổ vàng.':
    'Goes through the main screens in order: shop settings, gold price board, jewelry stock, the gold counter and the gold ledger.',
  'Tổng quan': 'Overview',
  'Tiếp: {screen} →': 'Next: {screen} →',
  'Màn {screen}/{screens} · Bước {current}/{total}': 'Screen {screen}/{screens} · Step {current}/{total}',
  'Bỏ qua': 'Skip',
  'Dừng hướng dẫn': 'Stop the guide',
  'Xem toàn bộ từ đầu': 'Start from the beginning',
  'Tiếp tục từ chỗ dừng': 'Continue where you left off',
  'Đang dừng ở: {screen}': 'Stopped at: {screen}',
  'Từ màn này đến hết': 'From this screen to the end',
  'Chỉ màn này': 'This screen only',
  'Hướng dẫn theo từng màn': 'Guides by screen',
  'Xem lại một màn riêng lẻ.': 'Replay a single screen.',
  'Chạy liền mạch qua {n} màn; màn tài khoản của bạn không dùng sẽ tự bỏ qua.': 'Runs through {n} screens in one go; screens your account cannot use are skipped.',
};

export default en;
