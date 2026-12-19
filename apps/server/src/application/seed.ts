// SPDX-License-Identifier: GPL-3.0-or-later
// Dữ liệu mẫu để dùng thử (chọn trong wizard). Toàn bộ hàng mẫu có tiền tố mã "DEMO".
import type { Row } from '../db/database.ts';
import { loadActor } from './auth.ts';
import { saveCategory, saveProduct } from './catalog.ts';
import { confirmReceipt, saveReceipt } from './inventory.ts';
import { saveCustomer, saveSupplier } from './partners.ts';
import { createItem, listGoldTypes, postPrices } from './jewelry.ts';
import type { Actor, AppContext } from '../core/context.ts';

export function seedSampleData(ctx: AppContext, adminId: string): void {
  const actor = loadActor(ctx, adminId, 'seed')!;
  const unit = (name: string) => ctx.db.get<Row>('SELECT id FROM units WHERE name = ?', name)!.id as string;
  const cat = {
    box: saveCategory(ctx, actor, null, { name: 'Hộp, túi đựng', active: true }),
    acc: saveCategory(ctx, actor, null, { name: 'Phụ kiện', active: true }),
    svc: saveCategory(ctx, actor, null, { name: 'Dịch vụ', active: true }),
  };
  const P = (sku: string, name: string, categoryId: string, units: { u: string; f: number; retail: number; whole?: number; bc?: string }[], track = true) =>
    saveProduct(ctx, actor, null, {
      sku,
      name,
      categoryId,
      trackInventory: track,
      active: true,
      units: units.map((x) => ({
        unitId: unit(x.u),
        factor: x.f,
        isBase: x.f === 1,
        retailPriceMinor: x.retail,
        wholesalePriceMinor: x.whole ?? null,
        barcodes: x.bc ? [x.bc] : [],
        active: true,
      })),
    });
  const ids: Record<string, string> = {};
  ids.box = P('DEMO01', 'Hộp nhung đựng nhẫn', cat.box, [
    { u: 'Cái', f: 1, retail: 30000, bc: '2000000000015' },
    { u: 'Hộp', f: 10, retail: 250000, bc: '2000000000022' },
  ]);
  ids.bag = P('DEMO02', 'Túi giấy quà tặng', cat.box, [{ u: 'Cái', f: 1, retail: 10000, bc: '2000000000046' }]);
  ids.cord = P('DEMO03', 'Dây đỏ đeo mặt dây', cat.acc, [{ u: 'Cái', f: 1, retail: 20000, bc: '2000000000060' }]);
  ids.cloth = P('DEMO04', 'Khăn lau trang sức', cat.acc, [{ u: 'Cái', f: 1, retail: 25000, bc: '2000000000084' }]);
  ids.clean = P('DEMO05', 'Dịch vụ đánh bóng, làm sạch', cat.svc, [{ u: 'Cái', f: 1, retail: 50000, bc: '2000000000091' }], false);
  ids.engrave = P('DEMO06', 'Khắc chữ lên nhẫn', cat.svc, [{ u: 'Cái', f: 1, retail: 80000, bc: '2000000000114' }], false);

  const sup = saveSupplier(ctx, actor, null, { name: 'Xưởng chế tác Mẫu', phone: '0900000000', address: null, note: 'Dữ liệu mẫu', active: true });
  const wholesale = ctx.db.get<Row>("SELECT id FROM customer_groups WHERE code = 'SI'")!.id as string;
  saveCustomer(ctx, actor, null, { name: 'Anh Khách Quen (mẫu)', phone: '0911111111', groupId: wholesale, creditLimitMinor: 0, address: null, taxCode: null, note: 'Khách mẫu', active: true });
  saveCustomer(ctx, actor, null, { name: 'Chị Hàng Xóm (mẫu)', phone: '0922222222', groupId: null, creditLimitMinor: 0, address: null, taxCode: null, note: null, active: true });

  const baseUnitOf = (productId: string) =>
    ctx.db.get<Row>('SELECT pu.id FROM product_units pu JOIN product_variants v ON v.id = pu.variant_id WHERE v.product_id = ? AND pu.is_base = 1', productId)!.id as string;
  const rid = saveReceipt(ctx, actor, null, {
    supplierId: sup,
    note: 'Tồn đầu kỳ (dữ liệu mẫu)',
    items: [
      { productUnitId: baseUnitOf(ids.box), qtyMilli: 50000, unitCostMinor: 15000 },
      { productUnitId: baseUnitOf(ids.bag), qtyMilli: 100000, unitCostMinor: 4000 },
      { productUnitId: baseUnitOf(ids.cord), qtyMilli: 40000, unitCostMinor: 8000 },
      { productUnitId: baseUnitOf(ids.cloth), qtyMilli: 30000, unitCostMinor: 10000 },
    ],
  });
  confirmReceipt(ctx, actor, rid);
  seedJewelry(ctx, actor);
}

/** Bảng giá + món trang sức mẫu (mã DEMO-...). Giá mẫu chỉ để dùng thử, không phải giá thị trường. */
function seedJewelry(ctx: AppContext, actor: Actor): void {
  const types = listGoldTypes(ctx);
  const gid = (code: string) => types.find((t) => t.code === code)!.id;
  const prices: Record<string, [number, number]> = {
    '9999': [8_300_000, 8_500_000],
    '24K': [8_200_000, 8_450_000],
    '18K': [6_000_000, 6_400_000],
    '14K': [4_600_000, 5_000_000],
    '10K': [3_200_000, 3_600_000],
    B925: [80_000, 120_000],
  };
  postPrices(ctx, actor, {
    effectiveAt: null,
    note: 'Giá mẫu để dùng thử',
    prices: Object.entries(prices).map(([code, [buy, sell]]) => ({ goldTypeId: gid(code), buyPerChiMinor: buy, sellPerChiMinor: sell })),
  });
  const I = (code: string, name: string, category: string, gold: string, grossLy: number, stoneLy: number, labor: number, stone: number, cost: number, kind: 'jewelry' | 'bar' = 'jewelry') =>
    createItem(ctx, actor, {
      code,
      name,
      category,
      kind,
      goldTypeId: gid(gold),
      grossWeightLy: grossLy,
      stoneWeightLy: stoneLy,
      laborMinor: labor,
      stonePriceMinor: stone,
      costMinor: cost,
      supplierName: 'Xưởng chế tác Mẫu',
      certificate: null,
      note: 'Dữ liệu mẫu',
      reason: null,
    });
  I('DEMO-N01', 'Nhẫn trơn 1 chỉ', 'Nhẫn trơn', '9999', 100, 0, 0, 0, 8_350_000, 'bar');
  I('DEMO-N02', 'Nhẫn trơn 5 phân', 'Nhẫn trơn', '9999', 50, 0, 0, 0, 4_175_000, 'bar');
  I('DEMO-M01', 'Vàng miếng 1 lượng', 'Vàng miếng', '9999', 1000, 0, 0, 0, 83_500_000, 'bar');
  I('DEMO-R01', 'Nhẫn nữ đính đá 18K', 'Nhẫn', '18K', 215, 25, 650_000, 300_000, 11_700_000);
  I('DEMO-R02', 'Nhẫn cưới 18K (nam)', 'Nhẫn cưới', '18K', 320, 0, 800_000, 0, 19_400_000);
  I('DEMO-D01', 'Dây chuyền 24K mắt xích', 'Dây chuyền', '24K', 500, 0, 1_200_000, 0, 41_500_000);
  I('DEMO-D02', 'Dây chuyền 14K', 'Dây chuyền', '14K', 280, 0, 900_000, 0, 13_200_000);
  I('DEMO-B01', 'Bông tai 18K đính đá', 'Bông tai', '18K', 120, 30, 500_000, 250_000, 5_700_000);
  I('DEMO-L01', 'Lắc tay 10K', 'Lắc tay', '10K', 350, 0, 700_000, 0, 11_300_000);
  I('DEMO-S01', 'Dây chuyền bạc 925', 'Bạc', 'B925', 150, 0, 150_000, 0, 200_000);
  I('DEMO-S02', 'Nhẫn bạc 925 đính đá', 'Bạc', 'B925', 80, 10, 120_000, 50_000, 150_000);
}
