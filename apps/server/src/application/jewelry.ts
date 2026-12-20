// SPDX-License-Identifier: GPL-3.0-or-later
// Nghiệp vụ vàng bạc: tuổi vàng, bảng giá có lịch sử, món trang sức theo mã, giao dịch bán / mua lại / đổi,
// sổ vàng nhập xuất (ly), kiểm kê theo trọng lượng. Mã BR tham chiếu docs/02-dac-ta.md.
import {
  DEFAULT_GOLD_TYPES,
  businessDate,
  GoldError,
  buyQuote,
  goldWeight,
  normalizePhone,
  normalizeSearch,
  ratioBp,
  sellQuote,
  type GoldTypeInput,
  type ItemInput,
  type JwTxnInput,
  type Permission,
  type PriceBoardInput,
} from '@jewelry/shared';
import type { Row } from '../db/database.ts';
import { type Actor, type AppContext, requirePerm } from '../core/context.ts';
import { approvalRequired, badRequest, conflict, notFound } from '../core/errors.ts';
import { uuidv7 } from '../core/ids.ts';
import { requireOpenShift } from './shifts.ts';
import { getDiscountLimits } from './settings.ts';

const wrap = <T>(fn: () => T): T => {
  try {
    return fn();
  } catch (e) {
    if (e instanceof GoldError) throw badRequest(e.message);
    throw e;
  }
};

// ---------------------------------------------------------------- tuổi vàng

/** Tạo tuổi vàng mặc định lúc thiết lập cửa hàng. */
export function ensureGoldTypes(ctx: AppContext): void {
  const sid = ctx.storeId();
  DEFAULT_GOLD_TYPES.forEach((g, i) => {
    ctx.db.run(
      'INSERT OR IGNORE INTO jw_gold_types(id, store_id, code, name, metal, purity, buyback_loss_bp, sort, active, created_at) VALUES (?,?,?,?,?,?,?,?,1,?)',
      uuidv7(),
      sid,
      g.code,
      g.name,
      g.metal,
      g.purity,
      g.buybackLossBp,
      i + 1,
      ctx.now(),
    );
  });
}

const goldTypeDto = (r: Row) => ({
  id: r.id as string,
  code: r.code as string,
  name: r.name as string,
  metal: r.metal as 'gold' | 'silver',
  purity: r.purity as number,
  buybackLossBp: r.buyback_loss_bp as number,
  sort: r.sort as number,
  active: !!r.active,
});

export function listGoldTypes(ctx: AppContext) {
  return ctx.db.all<Row>('SELECT * FROM jw_gold_types WHERE store_id = ? ORDER BY sort, code', ctx.storeId()).map(goldTypeDto);
}

function goldTypeRow(ctx: AppContext, id: string): Row {
  const r = ctx.db.get<Row>('SELECT * FROM jw_gold_types WHERE id = ? AND store_id = ?', id, ctx.storeId());
  if (!r) throw notFound('Tuổi vàng');
  return r;
}

export function saveGoldType(ctx: AppContext, actor: Actor, id: string | null, input: GoldTypeInput): string {
  requirePerm(actor, 'settings.manage');
  return ctx.db.tx(() => {
    const dup = ctx.db.get<Row>('SELECT id FROM jw_gold_types WHERE store_id = ? AND code = ? AND id <> ?', ctx.storeId(), input.code, id ?? '');
    if (dup) throw conflict('DUPLICATE_CODE', 'Mã tuổi vàng đã tồn tại');
    if (id) {
      const before = goldTypeDto(goldTypeRow(ctx, id));
      ctx.db.run(
        'UPDATE jw_gold_types SET code = ?, name = ?, metal = ?, purity = ?, buyback_loss_bp = ?, sort = ?, active = ? WHERE id = ?',
        input.code,
        input.name,
        input.metal,
        input.purity,
        input.buybackLossBp,
        input.sort,
        input.active ? 1 : 0,
        id,
      );
      ctx.audit(actor, 'gold_type.update', 'gold_type', id, { before, after: input });
      return id;
    }
    const nid = uuidv7();
    ctx.db.run(
      'INSERT INTO jw_gold_types(id, store_id, code, name, metal, purity, buyback_loss_bp, sort, active, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
      nid,
      ctx.storeId(),
      input.code,
      input.name,
      input.metal,
      input.purity,
      input.buybackLossBp,
      input.sort,
      input.active ? 1 : 0,
      ctx.now(),
    );
    ctx.audit(actor, 'gold_type.create', 'gold_type', nid, input);
    return nid;
  });
}

// ---------------------------------------------------------------- bảng giá

export interface PriceNow {
  priceId: string;
  goldTypeId: string;
  buyPerChiMinor: number;
  sellPerChiMinor: number;
  effectiveAt: number;
}

/** BR-05: giá hiện hành = dòng có thời điểm hiệu lực lớn nhất nhưng không sau thời điểm xét. */
export function priceAt(ctx: AppContext, goldTypeId: string, at = ctx.now()): PriceNow | null {
  const r = ctx.db.get<Row>(
    'SELECT * FROM jw_prices WHERE gold_type_id = ? AND effective_at <= ? ORDER BY effective_at DESC, created_at DESC LIMIT 1',
    goldTypeId,
    at,
  );
  return r ? { priceId: r.id, goldTypeId, buyPerChiMinor: r.buy_per_chi_minor, sellPerChiMinor: r.sell_per_chi_minor, effectiveAt: r.effective_at } : null;
}

export function priceBoard(ctx: AppContext) {
  const now = ctx.now();
  return listGoldTypes(ctx)
    .filter((g) => g.active)
    .map((g) => {
      const p = priceAt(ctx, g.id, now);
      const next = ctx.db.get<Row>(
        'SELECT * FROM jw_prices WHERE gold_type_id = ? AND effective_at > ? ORDER BY effective_at LIMIT 1',
        g.id,
        now,
      );
      return {
        goldType: g,
        current: p,
        scheduled: next ? { buyPerChiMinor: next.buy_per_chi_minor, sellPerChiMinor: next.sell_per_chi_minor, effectiveAt: next.effective_at } : null,
      };
    });
}

export function priceHistory(ctx: AppContext, range: { from: number; to: number }, goldTypeId?: string | null) {
  return ctx.db
    .all<Row>(
      `SELECT p.*, g.code AS gold_code, g.name AS gold_name, u.full_name AS user_name FROM jw_prices p
       JOIN jw_gold_types g ON g.id = p.gold_type_id JOIN users u ON u.id = p.created_by
       WHERE p.store_id = ? AND p.effective_at >= ? AND p.effective_at < ? ${goldTypeId ? 'AND p.gold_type_id = ?' : ''}
       ORDER BY p.effective_at DESC, p.created_at DESC LIMIT 1000`,
      ctx.storeId(),
      range.from,
      range.to,
      ...(goldTypeId ? [goldTypeId] : []),
    )
    .map((r) => ({
      id: r.id as string,
      goldTypeId: r.gold_type_id as string,
      goldCode: r.gold_code as string,
      goldName: r.gold_name as string,
      buyPerChiMinor: r.buy_per_chi_minor as number,
      sellPerChiMinor: r.sell_per_chi_minor as number,
      effectiveAt: r.effective_at as number,
      createdAt: r.created_at as number,
      userName: r.user_name as string,
      note: r.note as string | null,
    }));
}

/** BR-04, BR-06: cập nhật bảng giá (mỗi lần là một bản ghi mới), không cho hiệu lực lùi về quá khứ, bán ra >= mua vào. */
export function postPrices(ctx: AppContext, actor: Actor, input: PriceBoardInput): { count: number; effectiveAt: number } {
  requirePerm(actor, 'gold.price');
  const now = ctx.now();
  const at = input.effectiveAt ?? now;
  if (at < now - 60_000) throw badRequest('Không được đặt giá có hiệu lực lùi về quá khứ. Giao dịch đã chốt giữ nguyên giá cũ.');
  const seen = new Set<string>();
  return ctx.db.tx(() => {
    for (const p of input.prices) {
      if (seen.has(p.goldTypeId)) throw badRequest('Một tuổi vàng chỉ được nhập một lần trong một lần cập nhật');
      seen.add(p.goldTypeId);
      const g = goldTypeRow(ctx, p.goldTypeId);
      if (p.sellPerChiMinor < p.buyPerChiMinor) throw badRequest(`Giá bán ra phải lớn hơn hoặc bằng giá mua vào (${g.code})`);
      if (p.sellPerChiMinor === 0) throw badRequest(`Giá bán ra phải lớn hơn 0 (${g.code})`);
      const id = uuidv7();
      ctx.db.run(
        'INSERT INTO jw_prices(id, store_id, gold_type_id, buy_per_chi_minor, sell_per_chi_minor, effective_at, note, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
        id,
        ctx.storeId(),
        p.goldTypeId,
        p.buyPerChiMinor,
        p.sellPerChiMinor,
        at,
        input.note ?? null,
        actor.userId,
        now,
      );
      ctx.audit(actor, 'gold_price.post', 'gold_price', id, { gold: g.code, buy: p.buyPerChiMinor, sell: p.sellPerChiMinor, effectiveAt: at });
    }
    return { count: input.prices.length, effectiveAt: at };
  });
}

// ---------------------------------------------------------------- món trang sức

const ITEM_SELECT = `SELECT i.*, g.code AS gold_code, g.name AS gold_name FROM jw_items i JOIN jw_gold_types g ON g.id = i.gold_type_id`;

const itemDto = (r: Row) => ({
  id: r.id as string,
  code: r.code as string,
  name: r.name as string,
  category: r.category as string | null,
  kind: r.kind as 'jewelry' | 'bar' | 'old',
  goldTypeId: r.gold_type_id as string,
  goldCode: r.gold_code as string,
  goldName: r.gold_name as string,
  grossWeightLy: r.gross_weight_ly as number,
  stoneWeightLy: r.stone_weight_ly as number,
  goldWeightLy: r.gold_weight_ly as number,
  laborMinor: r.labor_minor as number,
  stonePriceMinor: r.stone_price_minor as number,
  costMinor: r.cost_minor as number,
  status: r.status as 'in_stock' | 'sold' | 'out' | 'lost' | 'voided',
  source: r.source as 'purchase' | 'buyback' | 'opening',
  supplierName: r.supplier_name as string | null,
  certificate: r.certificate as string | null,
  note: r.note as string | null,
  createdAt: r.created_at as number,
  updatedAt: r.updated_at as number,
  soldTxnId: r.sold_txn_id as string | null,
  sourceTxnId: r.source_txn_id as string | null,
  outReason: r.out_reason as string | null,
});
export type ItemDto = ReturnType<typeof itemDto>;

/** Giá bán hiện tại của món theo bảng giá (để hiển thị / in tem). */
function withPrice(ctx: AppContext, it: ItemDto) {
  const p = priceAt(ctx, it.goldTypeId);
  const q = p ? sellQuote({ goldWeightLy: it.goldWeightLy, sellPerChiMinor: p.sellPerChiMinor, laborMinor: it.laborMinor, stoneMinor: it.stonePriceMinor }) : null;
  return { ...it, sellPerChiMinor: p?.sellPerChiMinor ?? null, priceNowMinor: q?.totalMinor ?? null };
}

export function listItems(
  ctx: AppContext,
  f: { q?: string; status?: string; goldTypeId?: string; kind?: string; category?: string; limit?: number; offset?: number },
) {
  const where = ['i.store_id = ?'];
  const args: (string | number)[] = [ctx.storeId()];
  if (f.status && f.status !== 'all') {
    where.push('i.status = ?');
    args.push(f.status);
  }
  if (f.goldTypeId) {
    where.push('i.gold_type_id = ?');
    args.push(f.goldTypeId);
  }
  if (f.kind) {
    where.push('i.kind = ?');
    args.push(f.kind);
  }
  if (f.category) {
    where.push('i.category = ?');
    args.push(f.category);
  }
  if (f.q?.trim()) {
    where.push('(i.search_text LIKE ? OR i.code = ?)');
    args.push(`%${normalizeSearch(f.q)}%`, f.q.trim().toUpperCase());
  }
  const total = ctx.db.get<Row>(`SELECT COUNT(*) AS n FROM jw_items i WHERE ${where.join(' AND ')}`, ...args)!.n as number;
  const rows = ctx.db.all<Row>(
    `${ITEM_SELECT} WHERE ${where.join(' AND ')} ORDER BY i.created_at DESC LIMIT ? OFFSET ?`,
    ...args,
    Math.min(f.limit ?? 100, 1000),
    f.offset ?? 0,
  );
  return { total, items: rows.map((r) => withPrice(ctx, itemDto(r))) };
}

export function itemCategories(ctx: AppContext): string[] {
  return ctx.db
    .all<Row>("SELECT DISTINCT category FROM jw_items WHERE store_id = ? AND category IS NOT NULL AND category <> '' ORDER BY category", ctx.storeId())
    .map((r) => r.category as string);
}

function itemRow(ctx: AppContext, id: string): Row {
  const r = ctx.db.get<Row>(`${ITEM_SELECT} WHERE i.id = ? AND i.store_id = ?`, id, ctx.storeId());
  if (!r) throw notFound('Món');
  return r;
}

export function getItem(ctx: AppContext, id: string) {
  const it = withPrice(ctx, itemDto(itemRow(ctx, id)));
  const history = ctx.db
    .all<Row>('SELECT * FROM jw_ledger WHERE item_id = ? ORDER BY at, rowid', id)
    .map((r) => ({ at: r.at as number, direction: r.direction as string, weightLy: r.weight_ly as number, refType: r.ref_type as string, note: r.note as string | null }));
  return { ...it, history };
}

export function itemByCode(ctx: AppContext, code: string) {
  const r = ctx.db.get<Row>(`${ITEM_SELECT} WHERE i.store_id = ? AND i.code = ?`, ctx.storeId(), code.trim().toUpperCase());
  if (!r) throw notFound(`Món mã ${code}`);
  return withPrice(ctx, itemDto(r));
}

function ledger(ctx: AppContext, actor: Actor | null, e: { goldTypeId: string; direction: 'in' | 'out'; weightLy: number; refType: string; refId: string | null; itemId: string | null; note?: string | null }) {
  if (e.weightLy === 0) return;
  ctx.db.run(
    'INSERT INTO jw_ledger(id, store_id, at, gold_type_id, direction, weight_ly, ref_type, ref_id, item_id, note, actor_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    uuidv7(),
    ctx.storeId(),
    ctx.now(),
    e.goldTypeId,
    e.direction,
    e.weightLy,
    e.refType,
    e.refId,
    e.itemId,
    e.note ?? null,
    actor?.userId ?? null,
  );
}

function nextItemCode(ctx: AppContext): string {
  for (;;) {
    const code = `JW${String(ctx.nextCounter('JWITEM')).padStart(6, '0')}`;
    if (!ctx.db.get<Row>('SELECT 1 FROM jw_items WHERE store_id = ? AND code = ?', ctx.storeId(), code)) return code;
  }
}

function insertItem(
  ctx: AppContext,
  actor: Actor,
  input: ItemInput,
  source: 'purchase' | 'buyback' | 'opening',
  sourceTxnId: string | null,
): string {
  goldTypeRow(ctx, input.goldTypeId);
  const gold = wrap(() => goldWeight(input.grossWeightLy, input.stoneWeightLy));
  const code = input.code || nextItemCode(ctx);
  if (ctx.db.get<Row>('SELECT 1 FROM jw_items WHERE store_id = ? AND code = ?', ctx.storeId(), code)) throw conflict('DUPLICATE_CODE', `Mã món ${code} đã tồn tại`);
  const id = uuidv7();
  const now = ctx.now();
  ctx.db.run(
    `INSERT INTO jw_items(id, store_id, code, name, search_text, category, kind, gold_type_id, gross_weight_ly, stone_weight_ly, gold_weight_ly,
       labor_minor, stone_price_minor, cost_minor, status, source, supplier_name, certificate, note, created_by, created_at, updated_at, source_txn_id)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,'in_stock',?,?,?,?,?,?,?,?)`,
    id,
    ctx.storeId(),
    code,
    input.name,
    normalizeSearch(`${code} ${input.name} ${input.category ?? ''}`),
    input.category ?? null,
    input.kind,
    input.goldTypeId,
    input.grossWeightLy,
    input.stoneWeightLy,
    gold,
    input.laborMinor,
    input.stonePriceMinor,
    input.costMinor,
    source,
    input.supplierName ?? null,
    input.certificate ?? null,
    input.note ?? null,
    actor.userId,
    now,
    now,
    sourceTxnId,
  );
  return id;
}

/** BR-07, BR-08: nhập món mới, mỗi món một mã riêng; ghi sổ vàng nhập. */
export function createItem(ctx: AppContext, actor: Actor, input: ItemInput) {
  requirePerm(actor, 'jewelry.stock');
  return ctx.db.tx(() => {
    const id = insertItem(ctx, actor, input, 'purchase', null);
    const it = itemDto(itemRow(ctx, id));
    ledger(ctx, actor, { goldTypeId: it.goldTypeId, direction: 'in', weightLy: it.goldWeightLy, refType: 'stock_in', refId: id, itemId: id, note: input.supplierName });
    ctx.audit(actor, 'jw_item.create', 'jw_item', id, { code: it.code, goldWeightLy: it.goldWeightLy, laborMinor: it.laborMinor });
    return getItem(ctx, id);
  });
}

/** BR-09: chỉ sửa món còn trong kho; đổi trọng lượng / tiền công phải có lý do, ghi trước-sau, sổ vàng điều chỉnh phần chênh. */
export function updateItem(ctx: AppContext, actor: Actor, id: string, input: ItemInput) {
  requirePerm(actor, 'jewelry.stock');
  return ctx.db.tx(() => {
    const cur = itemDto(itemRow(ctx, id));
    if (cur.status !== 'in_stock') throw conflict('ITEM_NOT_IN_STOCK', 'Chỉ sửa được món còn trong kho');
    goldTypeRow(ctx, input.goldTypeId);
    const gold = wrap(() => goldWeight(input.grossWeightLy, input.stoneWeightLy));
    const code = input.code || cur.code;
    if (code !== cur.code && ctx.db.get<Row>('SELECT 1 FROM jw_items WHERE store_id = ? AND code = ? AND id <> ?', ctx.storeId(), code, id)) {
      throw conflict('DUPLICATE_CODE', `Mã món ${code} đã tồn tại`);
    }
    const sensitive =
      input.grossWeightLy !== cur.grossWeightLy ||
      input.stoneWeightLy !== cur.stoneWeightLy ||
      input.goldTypeId !== cur.goldTypeId ||
      input.laborMinor !== cur.laborMinor ||
      input.stonePriceMinor !== cur.stonePriceMinor ||
      input.costMinor !== cur.costMinor;
    if (sensitive && !input.reason) throw badRequest('Sửa trọng lượng, tuổi vàng, tiền công hoặc giá vốn phải ghi lý do');
    if (input.laborMinor !== cur.laborMinor || input.stonePriceMinor !== cur.stonePriceMinor) requirePerm(actor, 'products.price_override');
    ctx.db.run(
      `UPDATE jw_items SET code = ?, name = ?, search_text = ?, category = ?, kind = ?, gold_type_id = ?, gross_weight_ly = ?, stone_weight_ly = ?, gold_weight_ly = ?,
         labor_minor = ?, stone_price_minor = ?, cost_minor = ?, supplier_name = ?, certificate = ?, note = ?, updated_at = ? WHERE id = ?`,
      code,
      input.name,
      normalizeSearch(`${code} ${input.name} ${input.category ?? ''}`),
      input.category ?? null,
      input.kind,
      input.goldTypeId,
      input.grossWeightLy,
      input.stoneWeightLy,
      gold,
      input.laborMinor,
      input.stonePriceMinor,
      input.costMinor,
      input.supplierName ?? null,
      input.certificate ?? null,
      input.note ?? null,
      ctx.now(),
      id,
    );
    if (input.goldTypeId !== cur.goldTypeId) {
      ledger(ctx, actor, { goldTypeId: cur.goldTypeId, direction: 'out', weightLy: cur.goldWeightLy, refType: 'adjust', refId: id, itemId: id, note: input.reason });
      ledger(ctx, actor, { goldTypeId: input.goldTypeId, direction: 'in', weightLy: gold, refType: 'adjust', refId: id, itemId: id, note: input.reason });
    } else if (gold !== cur.goldWeightLy) {
      ledger(ctx, actor, {
        goldTypeId: cur.goldTypeId,
        direction: gold > cur.goldWeightLy ? 'in' : 'out',
        weightLy: Math.abs(gold - cur.goldWeightLy),
        refType: 'adjust',
        refId: id,
        itemId: id,
        note: input.reason,
      });
    }
    ctx.audit(actor, 'jw_item.update', 'jw_item', id, {
      reason: input.reason,
      before: { code: cur.code, goldTypeId: cur.goldTypeId, grossWeightLy: cur.grossWeightLy, stoneWeightLy: cur.stoneWeightLy, laborMinor: cur.laborMinor, stonePriceMinor: cur.stonePriceMinor, costMinor: cur.costMinor },
      after: { code, goldTypeId: input.goldTypeId, grossWeightLy: input.grossWeightLy, stoneWeightLy: input.stoneWeightLy, laborMinor: input.laborMinor, stonePriceMinor: input.stonePriceMinor, costMinor: input.costMinor },
    });
    return getItem(ctx, id);
  });
}

/** BR-10: xuất món khỏi kho (nấu, trả nhà cung cấp, chuyển chế tác) phải có lý do; ghi sổ vàng xuất. */
export function outItem(ctx: AppContext, actor: Actor, id: string, reason: string) {
  requirePerm(actor, 'inventory.adjust');
  return ctx.db.tx(() => {
    const cur = itemDto(itemRow(ctx, id));
    if (cur.status !== 'in_stock') throw conflict('ITEM_NOT_IN_STOCK', 'Món không còn trong kho');
    ctx.db.run("UPDATE jw_items SET status = 'out', out_reason = ?, updated_at = ? WHERE id = ?", reason, ctx.now(), id);
    ledger(ctx, actor, { goldTypeId: cur.goldTypeId, direction: 'out', weightLy: cur.goldWeightLy, refType: 'stock_out', refId: id, itemId: id, note: reason });
    ctx.audit(actor, 'jw_item.out', 'jw_item', id, { code: cur.code, reason, goldWeightLy: cur.goldWeightLy });
    return getItem(ctx, id);
  });
}

// ---------------------------------------------------------------- giao dịch

interface Need {
  perm: Permission;
  message: string;
}

/** Gom các quyền cần duyệt; kiểm hết rồi mới tiêu token (một thao tác có thể cần nhiều người duyệt). */
class Approvals {
  private needs: Need[] = [];
  readonly granted = new Map<Permission, string>();
  constructor(
    private readonly ctx: AppContext,
    private readonly actor: Actor,
    private readonly tokens: string | null | undefined,
  ) {}
  /** Trả id người duyệt (chính actor nếu có quyền). */
  require(perm: Permission, message: string, ok: (role: Actor['role']) => boolean = () => true): string {
    if (this.actor.permissions.has(perm) && ok(this.actor.role)) return this.actor.userId;
    const g = this.ctx.peekApproval(this.tokens, perm);
    if (g && ok(g.approverRole)) {
      this.granted.set(perm, g.token);
      return g.approverId;
    }
    this.needs.push({ perm, message });
    return '';
  }
  finish(): void {
    const n = this.needs[0];
    if (n) throw approvalRequired(n.perm, n.message);
    for (const t of this.granted.values()) this.ctx.consumeApproval(t);
  }
}

export interface PreparedLine {
  side: 'sell' | 'buy';
  itemId: string | null;
  itemCode: string | null;
  name: string;
  goldTypeId: string;
  goldTypeCode: string;
  grossWeightLy: number;
  stoneWeightLy: number;
  goldWeightLy: number;
  lossBp: number;
  lossWeightLy: number;
  netWeightLy: number;
  listPricePerChiMinor: number;
  pricePerChiMinor: number;
  priceId: string;
  overrideReason: string | null;
  overrideApproverId: string | null;
  goldAmountMinor: number;
  laborMinor: number;
  stoneMinor: number;
  lineTotalMinor: number;
  costMinor: number;
  fromItemId: string | null;
  appraiserId: string | null;
  appraisalNote: string | null;
}

export interface Prepared {
  kind: 'sale' | 'buyback' | 'exchange';
  lines: PreparedLine[];
  sellTotalMinor: number;
  buyTotalMinor: number;
  discountMinor: number;
  discountApproverId: string | null;
  netMinor: number;
  priceChanged: { goldTypeCode: string; side: 'sell' | 'buy'; shownMinor: number; currentMinor: number }[];
}

/** Tính giao dịch theo bảng giá hiện hành (BR-11..BR-19). check=false: chỉ báo giá, không đòi duyệt. */
export function prepareTxn(ctx: AppContext, actor: Actor, input: JwTxnInput, tokens: string | null | undefined, check: boolean): Prepared {
  if (!input.sell.length && !input.buy.length) throw badRequest('Giao dịch chưa có món nào');
  if (input.sell.length) requirePerm(actor, 'jewelry.sell');
  if (input.buy.length) requirePerm(actor, 'jewelry.buyback');
  const ap = new Approvals(ctx, actor, tokens);
  const lines: PreparedLine[] = [];
  const priceChanged: Prepared['priceChanged'] = [];
  const seen = new Set<string>();

  for (const s of input.sell) {
    if (seen.has(s.itemId)) throw badRequest('Một món chỉ được bán một lần trong giao dịch');
    seen.add(s.itemId);
    const it = itemDto(itemRow(ctx, s.itemId));
    if (it.status !== 'in_stock') throw conflict('ITEM_NOT_IN_STOCK', `Món ${it.code} không còn trong kho`);
    const p = priceAt(ctx, it.goldTypeId);
    if (!p) throw conflict('NO_PRICE', `Chưa có giá ${it.goldCode}. Cập nhật bảng giá trước khi bán.`);
    let price = p.sellPerChiMinor;
    let overrideApproverId: string | null = null;
    if (s.override) {
      if (!s.overrideReason) throw badRequest(`Sửa giá món ${it.code} phải ghi lý do`);
      price = s.pricePerChiMinor;
      if (check) overrideApproverId = ap.require('products.price_override', `Sửa giá vàng món ${it.code} cần người có quyền duyệt`) || null;
    } else if (s.pricePerChiMinor !== p.sellPerChiMinor) {
      priceChanged.push({ goldTypeCode: it.goldCode, side: 'sell', shownMinor: s.pricePerChiMinor, currentMinor: p.sellPerChiMinor });
    }
    const q = wrap(() => sellQuote({ goldWeightLy: it.goldWeightLy, sellPerChiMinor: price, laborMinor: it.laborMinor, stoneMinor: it.stonePriceMinor }));
    lines.push({
      side: 'sell',
      itemId: it.id,
      itemCode: it.code,
      name: it.name,
      goldTypeId: it.goldTypeId,
      goldTypeCode: it.goldCode,
      grossWeightLy: it.grossWeightLy,
      stoneWeightLy: it.stoneWeightLy,
      goldWeightLy: it.goldWeightLy,
      lossBp: 0,
      lossWeightLy: 0,
      netWeightLy: it.goldWeightLy,
      listPricePerChiMinor: p.sellPerChiMinor,
      pricePerChiMinor: price,
      priceId: p.priceId,
      overrideReason: s.override ? s.overrideReason : null,
      overrideApproverId,
      goldAmountMinor: q.goldAmountMinor,
      laborMinor: q.laborMinor,
      stoneMinor: q.stoneMinor,
      lineTotalMinor: q.totalMinor,
      costMinor: it.costMinor,
      fromItemId: null,
      appraiserId: null,
      appraisalNote: null,
    });
  }

  let appraiserId: string | null = null;
  if (input.buy.length && check) {
    // BR-14: vàng mua lại phải được người có chuyên môn kiểm định (thợ kiểm định hoặc người được cấp quyền).
    appraiserId = ap.require('jewelry.appraise', 'Vàng mua lại cần thợ kiểm định xác nhận (nhập PIN)') || null;
  }
  for (const b of input.buy) {
    const g = goldTypeDto(goldTypeRow(ctx, b.goldTypeId));
    const p = priceAt(ctx, g.id);
    if (!p) throw conflict('NO_PRICE', `Chưa có giá ${g.code}. Cập nhật bảng giá trước khi mua lại.`);
    const lossBp = b.lossBp ?? g.buybackLossBp;
    const needOverride = b.override || lossBp < g.buybackLossBp;
    let price = p.buyPerChiMinor;
    let overrideApproverId: string | null = null;
    if (needOverride) {
      if (!b.overrideReason) throw badRequest('Sửa giá mua hoặc giảm hao hụt phải ghi lý do');
      if (b.override) price = b.pricePerChiMinor;
      if (check) overrideApproverId = ap.require('products.price_override', 'Sửa giá mua vào / hao hụt cần người có quyền duyệt') || null;
    }
    if (!b.override && b.pricePerChiMinor !== p.buyPerChiMinor) {
      priceChanged.push({ goldTypeCode: g.code, side: 'buy', shownMinor: b.pricePerChiMinor, currentMinor: p.buyPerChiMinor });
    }
    const q = wrap(() => buyQuote({ grossWeightLy: b.grossWeightLy, stoneWeightLy: b.stoneWeightLy, lossBp, buyPerChiMinor: price }));
    let fromItemId: string | null = null;
    if (b.fromItemCode) {
      const from = ctx.db.get<Row>('SELECT id, status FROM jw_items WHERE store_id = ? AND code = ?', ctx.storeId(), b.fromItemCode.toUpperCase());
      if (!from) throw notFound(`Món mã ${b.fromItemCode}`);
      if (from.status !== 'sold') throw conflict('ITEM_NOT_SOLD', `Món ${b.fromItemCode} chưa được bán ra nên không thể mua lại theo mã`);
      fromItemId = from.id as string;
    }
    lines.push({
      side: 'buy',
      itemId: null,
      itemCode: null,
      name: b.name,
      goldTypeId: g.id,
      goldTypeCode: g.code,
      grossWeightLy: b.grossWeightLy,
      stoneWeightLy: b.stoneWeightLy,
      goldWeightLy: q.goldWeightLy,
      lossBp,
      lossWeightLy: q.lossWeightLy,
      netWeightLy: q.netWeightLy,
      listPricePerChiMinor: p.buyPerChiMinor,
      pricePerChiMinor: price,
      priceId: p.priceId,
      overrideReason: needOverride ? b.overrideReason : null,
      overrideApproverId,
      goldAmountMinor: q.amountMinor,
      laborMinor: 0,
      stoneMinor: 0,
      lineTotalMinor: q.amountMinor,
      costMinor: q.amountMinor,
      fromItemId,
      appraiserId,
      appraisalNote: b.appraisalNote,
    });
  }

  const sellTotal = lines.filter((l) => l.side === 'sell').reduce((a, l) => a + l.lineTotalMinor, 0);
  const buyTotal = lines.filter((l) => l.side === 'buy').reduce((a, l) => a + l.lineTotalMinor, 0);
  const workTotal = lines.filter((l) => l.side === 'sell').reduce((a, l) => a + l.laborMinor + l.stoneMinor, 0);
  // BR-19: chỉ giảm trên tiền công + tiền đá, không giảm vào giá trị vàng; vượt hạn mức vai trò cần duyệt.
  let discountApproverId: string | null = null;
  if (input.discountMinor > 0) {
    if (!input.sell.length) throw badRequest('Chỉ giảm giá khi có món bán ra');
    if (input.discountMinor > workTotal) throw badRequest('Chỉ được giảm trên tiền công và tiền đá, không giảm vào giá trị vàng');
    if (!input.discountReason) throw badRequest('Giảm giá phải ghi lý do');
    if (check) {
      const limits = getDiscountLimits(ctx);
      const within = (role: Actor['role']) => {
        const l = limits[role];
        if (!l) return false;
        if (l.orderBp !== null && ratioBp(input.discountMinor, workTotal) > l.orderBp) return false;
        if (l.maxOrderMinor !== null && input.discountMinor > l.maxOrderMinor) return false;
        return true;
      };
      discountApproverId = ap.require('sales.discount', 'Giảm giá vượt hạn mức, cần quản lý duyệt', within) || null;
    }
  }
  if (check) ap.finish();
  const kind = input.sell.length && input.buy.length ? 'exchange' : input.sell.length ? 'sale' : 'buyback';
  return {
    kind,
    lines,
    sellTotalMinor: sellTotal,
    buyTotalMinor: buyTotal,
    discountMinor: input.discountMinor,
    discountApproverId,
    netMinor: sellTotal - input.discountMinor - buyTotal,
    priceChanged,
  };
}

export function quoteTxn(ctx: AppContext, actor: Actor, input: JwTxnInput) {
  const p = prepareTxn(ctx, actor, input, null, false);
  return { ...p, lines: p.lines.map(({ overrideApproverId: _a, appraiserId: _b, ...l }) => l) };
}

/** BR-11..BR-20: chốt giao dịch, khóa giá tại thời điểm chốt, chống gửi trùng bằng Idempotency-Key. */
export function createTxn(ctx: AppContext, actor: Actor, input: JwTxnInput, idempotencyKey: string, tokens: string | null | undefined) {
  if (!idempotencyKey || idempotencyKey.length < 8) throw badRequest('Thiếu Idempotency-Key');
  return ctx.db.tx(() => {
    const prev = ctx.db.get<Row>('SELECT id FROM jw_txns WHERE idempotency_key = ?', idempotencyKey);
    if (prev) return getTxn(ctx, prev.id as string);
    const shift = requireOpenShift(ctx);
    const prep = prepareTxn(ctx, actor, input, tokens, true);
    if (prep.priceChanged.length) {
      throw conflict('PRICE_CHANGED', 'Bảng giá vừa thay đổi. Kiểm tra lại giá trước khi chốt.', prep.priceChanged);
    }
    // BR-15: mua lại phải có tên và số điện thoại người bán.
    let customerName = input.customerName ?? null;
    let customerPhone = normalizePhone(input.customerPhone);
    if (input.customerId) {
      const c = ctx.db.get<Row>('SELECT name, phone FROM customers WHERE id = ? AND store_id = ?', input.customerId, ctx.storeId());
      if (!c) throw notFound('Khách hàng');
      customerName ??= c.name as string;
      customerPhone ??= (c.phone as string | null) ?? null;
    }
    if (input.buy.length && (!customerName || !customerPhone)) throw badRequest('Mua lại vàng phải ghi tên và số điện thoại người bán');

    // BR-17: thanh toán phải khớp đúng số tiền chênh lệch; không bán nợ hàng vàng.
    const pay = input.payments;
    const paySum = pay.reduce((a, p) => a + p.amountMinor, 0);
    const need = Math.abs(prep.netMinor);
    if (paySum !== need) throw badRequest(`Tổng thanh toán phải đúng ${need} đồng`, { needMinor: need, paidMinor: paySum });
    const direction: 'in' | 'out' = prep.netMinor >= 0 ? 'in' : 'out';
    if (direction === 'out' && pay.some((p) => p.method === 'card')) throw badRequest('Tiệm trả tiền cho khách chỉ bằng tiền mặt hoặc chuyển khoản');

    const id = uuidv7();
    const now = ctx.now();
    const docNo = ctx.nextDocNo(prep.kind === 'sale' ? 'BV' : prep.kind === 'buyback' ? 'MV' : 'DV', now);
    ctx.db.run(
      `INSERT INTO jw_txns(id, store_id, doc_no, kind, customer_id, customer_name, customer_phone, customer_doc, shift_id, cashier_id, sell_total_minor, buy_total_minor,
         discount_minor, discount_reason, discount_approver_id, net_minor, status, note, created_at, idempotency_key)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'completed',?,?,?)`,
      id,
      ctx.storeId(),
      docNo,
      prep.kind,
      input.customerId ?? null,
      customerName,
      customerPhone,
      input.customerDoc ?? null,
      shift.id,
      actor.userId,
      prep.sellTotalMinor,
      prep.buyTotalMinor,
      prep.discountMinor,
      input.discountReason ?? null,
      prep.discountMinor > 0 && prep.discountApproverId !== actor.userId ? prep.discountApproverId : null,
      prep.netMinor,
      input.note ?? null,
      now,
      idempotencyKey,
    );
    prep.lines.forEach((l, i) => {
      let itemId = l.itemId;
      if (l.side === 'sell') {
        const r = ctx.db.run("UPDATE jw_items SET status = 'sold', sold_txn_id = ?, updated_at = ? WHERE id = ? AND status = 'in_stock'", id, now, l.itemId!);
        if (r.changes !== 1) throw conflict('ITEM_NOT_IN_STOCK', `Món ${l.itemCode} vừa được bán ở nơi khác`);
        ledger(ctx, actor, { goldTypeId: l.goldTypeId, direction: 'out', weightLy: l.goldWeightLy, refType: 'sale', refId: id, itemId: l.itemId, note: docNo });
      } else {
        // BR-18: vàng mua lại vào kho thành một món "vàng cũ" có mã riêng, giá vốn = số tiền đã trả.
        itemId = insertItem(
          ctx,
          actor,
          {
            code: null,
            name: l.name,
            category: 'Vàng cũ',
            kind: 'old',
            goldTypeId: l.goldTypeId,
            grossWeightLy: l.grossWeightLy,
            stoneWeightLy: l.stoneWeightLy,
            laborMinor: 0,
            stonePriceMinor: 0,
            costMinor: l.lineTotalMinor,
            supplierName: customerName,
            certificate: null,
            note: l.appraisalNote,
            reason: null,
          },
          'buyback',
          id,
        );
        ledger(ctx, actor, { goldTypeId: l.goldTypeId, direction: 'in', weightLy: l.goldWeightLy, refType: 'buyback', refId: id, itemId, note: docNo });
      }
      ctx.db.run(
        `INSERT INTO jw_txn_lines(id, txn_id, side, item_id, item_code, name, gold_type_id, gold_type_code, gross_weight_ly, stone_weight_ly, gold_weight_ly, loss_bp,
           loss_weight_ly, net_weight_ly, list_price_per_chi_minor, price_per_chi_minor, price_id, price_override_reason, price_override_approver_id, gold_amount_minor,
           labor_minor, stone_minor, line_total_minor, cost_minor, from_item_id, appraiser_id, appraisal_note, sort)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        uuidv7(),
        id,
        l.side,
        itemId,
        l.side === 'sell' ? l.itemCode : (ctx.db.get<Row>('SELECT code FROM jw_items WHERE id = ?', itemId!)!.code as string),
        l.name,
        l.goldTypeId,
        l.goldTypeCode,
        l.grossWeightLy,
        l.stoneWeightLy,
        l.goldWeightLy,
        l.lossBp,
        l.lossWeightLy,
        l.netWeightLy,
        l.listPricePerChiMinor,
        l.pricePerChiMinor,
        l.priceId,
        l.overrideReason,
        l.overrideApproverId,
        l.goldAmountMinor,
        l.laborMinor,
        l.stoneMinor,
        l.lineTotalMinor,
        l.costMinor,
        l.fromItemId,
        l.appraiserId,
        l.appraisalNote,
        i,
      );
    });
    for (const p of pay) {
      ctx.db.run(
        "INSERT INTO jw_payments(id, txn_id, shift_id, method, direction, amount_minor, kind, paid_at) VALUES (?,?,?,?,?,?,'payment',?)",
        uuidv7(),
        id,
        shift.id,
        p.method,
        direction,
        p.amountMinor,
        now,
      );
    }
    ctx.touchTxnTime(now);
    ctx.audit(actor, 'jw_txn.create', 'jw_txn', id, {
      docNo,
      kind: prep.kind,
      netMinor: prep.netMinor,
      discountMinor: prep.discountMinor,
      discountReason: input.discountReason,
      overrides: prep.lines.filter((l) => l.overrideReason).map((l) => ({ name: l.name, list: l.listPricePerChiMinor, price: l.pricePerChiMinor, lossBp: l.lossBp, reason: l.overrideReason })),
    });
    ctx.outbox('jw_txn', id, 'jw_txn.completed', { txnId: id, docNo });
    return getTxn(ctx, id);
  });
}

/** Phiếu "của mình" khi không có sales.view_all: mình lập (thu ngân) hoặc có dòng mình kiểm định (thợ kiểm định). */
const OWN_TXN_SQL = '(t.cashier_id = ? OR EXISTS (SELECT 1 FROM jw_txn_lines ol WHERE ol.txn_id = t.id AND ol.appraiser_id = ?))';

/** Xem một giao dịch theo quyền: không có sales.view_all thì chỉ xem phiếu của mình (khớp với danh sách). */
export function getTxnFor(ctx: AppContext, actor: Actor, id: string) {
  if (!actor.permissions.has('sales.view_all')) {
    const own = ctx.db.get<Row>(`SELECT 1 AS x FROM jw_txns t WHERE t.id = ? AND t.store_id = ? AND ${OWN_TXN_SQL}`, id, ctx.storeId(), actor.userId, actor.userId);
    if (!own) throw notFound('Giao dịch');
  }
  return getTxn(ctx, id);
}

export function getTxn(ctx: AppContext, id: string) {
  const t = ctx.db.get<Row>(
    `SELECT t.*, u.full_name AS cashier_name, v.full_name AS voided_by_name, d.full_name AS discount_approver_name
     FROM jw_txns t JOIN users u ON u.id = t.cashier_id LEFT JOIN users v ON v.id = t.voided_by LEFT JOIN users d ON d.id = t.discount_approver_id
     WHERE t.id = ? AND t.store_id = ?`,
    id,
    ctx.storeId(),
  );
  if (!t) throw notFound('Giao dịch');
  const lines = ctx.db
    .all<Row>(
      `SELECT l.*, a.full_name AS appraiser_name, o.full_name AS override_approver_name FROM jw_txn_lines l
       LEFT JOIN users a ON a.id = l.appraiser_id LEFT JOIN users o ON o.id = l.price_override_approver_id WHERE l.txn_id = ? ORDER BY l.sort`,
      id,
    )
    .map((l) => ({
      side: l.side as 'sell' | 'buy',
      itemId: l.item_id as string | null,
      itemCode: l.item_code as string | null,
      name: l.name as string,
      goldTypeCode: l.gold_type_code as string,
      grossWeightLy: l.gross_weight_ly as number,
      stoneWeightLy: l.stone_weight_ly as number,
      goldWeightLy: l.gold_weight_ly as number,
      lossBp: l.loss_bp as number,
      lossWeightLy: l.loss_weight_ly as number,
      netWeightLy: l.net_weight_ly as number,
      listPricePerChiMinor: l.list_price_per_chi_minor as number,
      pricePerChiMinor: l.price_per_chi_minor as number,
      overrideReason: l.price_override_reason as string | null,
      overrideApproverName: l.override_approver_name as string | null,
      goldAmountMinor: l.gold_amount_minor as number,
      laborMinor: l.labor_minor as number,
      stoneMinor: l.stone_minor as number,
      lineTotalMinor: l.line_total_minor as number,
      appraiserName: l.appraiser_name as string | null,
      appraisalNote: l.appraisal_note as string | null,
    }));
  const payments = ctx.db
    .all<Row>('SELECT method, direction, amount_minor, kind, paid_at FROM jw_payments WHERE txn_id = ? ORDER BY paid_at, rowid', id)
    .map((p) => ({ method: p.method as string, direction: p.direction as 'in' | 'out', amountMinor: p.amount_minor as number, kind: p.kind as string, paidAt: p.paid_at as number }));
  return {
    id: t.id as string,
    docNo: t.doc_no as string,
    kind: t.kind as 'sale' | 'buyback' | 'exchange',
    status: t.status as 'completed' | 'voided',
    customerId: t.customer_id as string | null,
    customerName: t.customer_name as string | null,
    customerPhone: t.customer_phone as string | null,
    customerDoc: t.customer_doc as string | null,
    cashierName: t.cashier_name as string,
    sellTotalMinor: t.sell_total_minor as number,
    buyTotalMinor: t.buy_total_minor as number,
    discountMinor: t.discount_minor as number,
    discountReason: t.discount_reason as string | null,
    discountApproverName: t.discount_approver_name as string | null,
    netMinor: t.net_minor as number,
    note: t.note as string | null,
    createdAt: t.created_at as number,
    voidedAt: t.voided_at as number | null,
    voidedByName: t.voided_by_name as string | null,
    voidReason: t.void_reason as string | null,
    lines,
    payments,
  };
}

export function listTxns(ctx: AppContext, actor: Actor, range: { from: number; to: number }, f: { q?: string; kind?: string; status?: string }) {
  const where = ['t.store_id = ?', 't.created_at >= ?', 't.created_at < ?'];
  const args: (string | number)[] = [ctx.storeId(), range.from, range.to];
  if (!actor.permissions.has('sales.view_all')) {
    // Thợ kiểm định không lập phiếu: trước đây danh sách của họ luôn trống
    where.push(OWN_TXN_SQL);
    args.push(actor.userId, actor.userId);
  }
  if (f.kind) {
    where.push('t.kind = ?');
    args.push(f.kind);
  }
  if (f.status) {
    where.push('t.status = ?');
    args.push(f.status);
  }
  if (f.q?.trim()) {
    where.push("(t.doc_no LIKE ? OR t.customer_phone LIKE ? OR t.customer_name LIKE ? OR EXISTS (SELECT 1 FROM jw_txn_lines l WHERE l.txn_id = t.id AND l.item_code = ?))");
    const like = `%${f.q.trim()}%`;
    args.push(like, like, like, f.q.trim().toUpperCase());
  }
  return ctx.db
    .all<Row>(
      `SELECT t.*, u.full_name AS cashier_name,
         (SELECT COALESCE(SUM(gold_weight_ly),0) FROM jw_txn_lines WHERE txn_id = t.id AND side = 'sell') AS sell_ly,
         (SELECT COALESCE(SUM(gold_weight_ly),0) FROM jw_txn_lines WHERE txn_id = t.id AND side = 'buy') AS buy_ly
       FROM jw_txns t JOIN users u ON u.id = t.cashier_id WHERE ${where.join(' AND ')} ORDER BY t.created_at DESC LIMIT 500`,
      ...args,
    )
    .map((t) => ({
      id: t.id as string,
      docNo: t.doc_no as string,
      kind: t.kind as string,
      status: t.status as string,
      customerName: t.customer_name as string | null,
      customerPhone: t.customer_phone as string | null,
      cashierName: t.cashier_name as string,
      sellTotalMinor: t.sell_total_minor as number,
      buyTotalMinor: t.buy_total_minor as number,
      discountMinor: t.discount_minor as number,
      netMinor: t.net_minor as number,
      sellWeightLy: t.sell_ly as number,
      buyWeightLy: t.buy_ly as number,
      createdAt: t.created_at as number,
    }));
}

/** BR-21: hủy giao dịch cần quyền hủy (hoặc PIN người có quyền) + lý do; hoàn kho, đảo sổ vàng, đảo tiền trong ca đang mở. */
export function voidTxn(ctx: AppContext, actor: Actor, id: string, reason: string, tokens: string | null | undefined) {
  return ctx.db.tx(() => {
    const t = ctx.db.get<Row>('SELECT * FROM jw_txns WHERE id = ? AND store_id = ?', id, ctx.storeId());
    if (!t) throw notFound('Giao dịch');
    if (t.status !== 'completed') throw conflict('ALREADY_VOIDED', 'Giao dịch đã hủy');
    const ap = new Approvals(ctx, actor, tokens);
    const approver = ap.require('sales.void', 'Hủy giao dịch vàng cần quản lý duyệt');
    const shift = requireOpenShift(ctx);
    const lines = ctx.db.all<Row>('SELECT * FROM jw_txn_lines WHERE txn_id = ?', id);
    for (const l of lines) {
      if (l.side === 'buy') {
        const it = ctx.db.get<Row>('SELECT status, code FROM jw_items WHERE id = ?', l.item_id);
        if (it?.status !== 'in_stock') throw conflict('BUYBACK_ITEM_MOVED', `Món vàng cũ ${it?.code ?? ''} đã bán hoặc xuất, không hủy được giao dịch. Lập giao dịch điều chỉnh mới.`);
      }
    }
    ap.finish();
    const now = ctx.now();
    for (const l of lines) {
      if (l.side === 'sell') {
        ctx.db.run("UPDATE jw_items SET status = 'in_stock', sold_txn_id = NULL, updated_at = ? WHERE id = ?", now, l.item_id);
        ledger(ctx, actor, { goldTypeId: l.gold_type_id, direction: 'in', weightLy: l.gold_weight_ly, refType: 'void', refId: id, itemId: l.item_id, note: t.doc_no });
      } else {
        ctx.db.run("UPDATE jw_items SET status = 'voided', updated_at = ? WHERE id = ?", now, l.item_id);
        ledger(ctx, actor, { goldTypeId: l.gold_type_id, direction: 'out', weightLy: l.gold_weight_ly, refType: 'void', refId: id, itemId: l.item_id, note: t.doc_no });
      }
    }
    const pays = ctx.db.all<Row>("SELECT * FROM jw_payments WHERE txn_id = ? AND kind = 'payment'", id);
    for (const p of pays) {
      ctx.db.run(
        "INSERT INTO jw_payments(id, txn_id, shift_id, method, direction, amount_minor, kind, paid_at) VALUES (?,?,?,?,?,?,'void_refund',?)",
        uuidv7(),
        id,
        shift.id,
        p.method,
        p.direction === 'in' ? 'out' : 'in',
        p.amount_minor,
        now,
      );
    }
    ctx.db.run(
      "UPDATE jw_txns SET status = 'voided', voided_at = ?, voided_by = ?, void_reason = ?, void_approver_id = ? WHERE id = ?",
      now,
      actor.userId,
      reason,
      approver !== actor.userId ? approver : null,
      id,
    );
    ctx.audit(actor, 'jw_txn.void', 'jw_txn', id, { docNo: t.doc_no, reason, netMinor: t.net_minor }, approver !== actor.userId ? approver : null);
    return getTxn(ctx, id);
  });
}

// ---------------------------------------------------------------- ca, báo cáo

/** Tiền mặt / chuyển khoản của giao dịch vàng trong ca (BR-22, đối soát cuối ca). */
export function shiftJewelryCash(ctx: AppContext, shiftId: string) {
  const rows = ctx.db.all<Row>('SELECT method, direction, SUM(amount_minor) AS amount FROM jw_payments WHERE shift_id = ? GROUP BY method, direction', shiftId);
  const s = (m: string, d: string) => (rows.find((r) => r.method === m && r.direction === d)?.amount as number) ?? 0;
  const n = ctx.db.get<Row>("SELECT COUNT(*) AS n FROM jw_txns WHERE shift_id = ? AND status = 'completed'", shiftId)!.n as number;
  return {
    jwCashInMinor: s('cash', 'in'),
    jwCashOutMinor: s('cash', 'out'),
    jwTransferInMinor: s('bank_transfer', 'in'),
    jwTransferOutMinor: s('bank_transfer', 'out'),
    jwCardInMinor: s('card', 'in'),
    jwTxnCount: n,
  };
}

/** Tồn kho theo tuổi vàng, định giá theo giá mua vào / bán ra hiện hành. */
/** Tổng quan quầy vàng: doanh thu bán 7 ngày, tiền thu theo hình thức hôm nay, giao dịch gần đây. */
export function goldDashboard(ctx: AppContext, todayFrom: number, todayTo: number) {
  const tz = ctx.tz();
  const from = todayFrom - 6 * 86400_000;
  const rows = ctx.db.all<Row>(
    "SELECT created_at, sell_total_minor - discount_minor AS sell, buy_total_minor AS buy FROM jw_txns WHERE store_id = ? AND status = 'completed' AND created_at >= ? AND created_at < ?",
    ctx.storeId(),
    from,
    todayTo,
  );
  const days = new Map<string, { sell: number; buy: number; n: number }>();
  for (let t = from + 12 * 3600_000; t < todayTo; t += 86400_000) days.set(businessDate(t, tz), { sell: 0, buy: 0, n: 0 });
  for (const r of rows) {
    const d = days.get(businessDate(r.created_at as number, tz));
    if (!d) continue;
    d.sell += r.sell as number;
    d.buy += r.buy as number;
    d.n += 1;
  }
  const last7 = [...days.entries()].map(([k, v]) => ({ key: k, label: `${k.slice(6, 8)}/${k.slice(4, 6)}`, netMinor: v.sell, buyMinor: v.buy, txns: v.n }));
  const byPayment: Record<string, number> = {};
  for (const r of ctx.db.all<Row>(
    `SELECT p.method, SUM(CASE WHEN p.direction = 'in' THEN p.amount_minor ELSE 0 END) AS a FROM jw_payments p JOIN jw_txns t ON t.id = p.txn_id
     WHERE t.store_id = ? AND p.paid_at >= ? AND p.paid_at < ? GROUP BY p.method`,
    ctx.storeId(),
    todayFrom,
    todayTo,
  ))
    if ((r.a as number) > 0) byPayment[r.method as string] = r.a as number;
  const recent = ctx.db
    .all<Row>(
      "SELECT id, doc_no, kind, customer_name, net_minor, created_at FROM jw_txns WHERE store_id = ? AND status = 'completed' ORDER BY created_at DESC LIMIT 6",
      ctx.storeId(),
    )
    .map((r) => ({ id: r.id as string, docNo: r.doc_no as string, kind: r.kind as string, customerName: (r.customer_name as string | null) ?? null, netMinor: r.net_minor as number, createdAt: r.created_at as number }));
  return { last7, byPayment, recent };
}

export function stockSummary(ctx: AppContext) {
  const rows = ctx.db.all<Row>(
    `SELECT g.id, g.code, g.name, i.kind, COUNT(i.id) AS n, COALESCE(SUM(i.gold_weight_ly),0) AS gold_ly, COALESCE(SUM(i.gross_weight_ly),0) AS gross_ly,
            COALESCE(SUM(i.cost_minor),0) AS cost, COALESCE(SUM(i.labor_minor + i.stone_price_minor),0) AS work
     FROM jw_gold_types g JOIN jw_items i ON i.gold_type_id = g.id AND i.status = 'in_stock'
     WHERE g.store_id = ? GROUP BY g.id, i.kind ORDER BY g.sort, i.kind`,
    ctx.storeId(),
  );
  return rows.map((r) => {
    const p = priceAt(ctx, r.id as string);
    return {
      goldTypeId: r.id as string,
      goldCode: r.code as string,
      goldName: r.name as string,
      kind: r.kind as string,
      count: r.n as number,
      grossWeightLy: r.gross_ly as number,
      goldWeightLy: r.gold_ly as number,
      costMinor: r.cost as number,
      buyValueMinor: p ? Number((BigInt(r.gold_ly as number) * BigInt(p.buyPerChiMinor) + 50n) / 100n) : null,
      sellValueMinor: p ? Number((BigInt(r.gold_ly as number) * BigInt(p.sellPerChiMinor) + 50n) / 100n) + (r.work as number) : null,
    };
  });
}

/** BR-23: sổ vàng nhập / xuất theo tuổi vàng: tồn đầu, nhập, xuất, tồn cuối (ly). */
export function ledgerReport(ctx: AppContext, range: { from: number; to: number }, goldTypeId?: string | null) {
  const types = listGoldTypes(ctx).filter((g) => !goldTypeId || g.id === goldTypeId);
  const summary = types.map((g) => {
    const open = ctx.db.get<Row>(
      "SELECT COALESCE(SUM(CASE direction WHEN 'in' THEN weight_ly ELSE -weight_ly END),0) AS v FROM jw_ledger WHERE gold_type_id = ? AND at < ?",
      g.id,
      range.from,
    )!.v as number;
    const io = ctx.db.get<Row>(
      `SELECT COALESCE(SUM(weight_ly) FILTER (WHERE direction = 'in'),0) AS i, COALESCE(SUM(weight_ly) FILTER (WHERE direction = 'out'),0) AS o
       FROM jw_ledger WHERE gold_type_id = ? AND at >= ? AND at < ?`,
      g.id,
      range.from,
      range.to,
    )!;
    return { goldTypeId: g.id, goldCode: g.code, goldName: g.name, openingLy: open, inLy: io.i as number, outLy: io.o as number, closingLy: open + (io.i as number) - (io.o as number) };
  });
  const entries = ctx.db
    .all<Row>(
      `SELECT l.*, g.code AS gold_code, i.code AS item_code, i.name AS item_name, u.full_name AS user_name FROM jw_ledger l
       JOIN jw_gold_types g ON g.id = l.gold_type_id LEFT JOIN jw_items i ON i.id = l.item_id LEFT JOIN users u ON u.id = l.actor_id
       WHERE l.store_id = ? AND l.at >= ? AND l.at < ? ${goldTypeId ? 'AND l.gold_type_id = ?' : ''} ORDER BY l.at, l.rowid LIMIT 5000`,
      ctx.storeId(),
      range.from,
      range.to,
      ...(goldTypeId ? [goldTypeId] : []),
    )
    .map((r) => ({
      at: r.at as number,
      goldCode: r.gold_code as string,
      direction: r.direction as 'in' | 'out',
      weightLy: r.weight_ly as number,
      refType: r.ref_type as string,
      itemCode: r.item_code as string | null,
      itemName: r.item_name as string | null,
      note: r.note as string | null,
      userName: r.user_name as string | null,
    }));
  return { summary, entries };
}

/** BR-26: lãi gộp hàng vàng = doanh thu bán (sau giảm) - giá vốn món đã bán; kèm tổng mua lại. */
export function profitReport(ctx: AppContext, range: { from: number; to: number }) {
  const rows = ctx.db.all<Row>(
    `SELECT l.gold_type_code AS code, COUNT(*) AS n, SUM(l.gold_weight_ly) AS ly, SUM(l.gold_amount_minor) AS gold, SUM(l.labor_minor + l.stone_minor) AS work,
            SUM(l.line_total_minor) AS revenue, SUM(l.cost_minor) AS cost
     FROM jw_txn_lines l JOIN jw_txns t ON t.id = l.txn_id
     WHERE t.store_id = ? AND t.status = 'completed' AND l.side = 'sell' AND t.created_at >= ? AND t.created_at < ? GROUP BY l.gold_type_code ORDER BY l.gold_type_code`,
    ctx.storeId(),
    range.from,
    range.to,
  );
  const buys = ctx.db.all<Row>(
    `SELECT l.gold_type_code AS code, COUNT(*) AS n, SUM(l.gold_weight_ly) AS ly, SUM(l.net_weight_ly) AS net_ly, SUM(l.line_total_minor) AS amount
     FROM jw_txn_lines l JOIN jw_txns t ON t.id = l.txn_id
     WHERE t.store_id = ? AND t.status = 'completed' AND l.side = 'buy' AND t.created_at >= ? AND t.created_at < ? GROUP BY l.gold_type_code ORDER BY l.gold_type_code`,
    ctx.storeId(),
    range.from,
    range.to,
  );
  const disc = ctx.db.get<Row>(
    "SELECT COALESCE(SUM(discount_minor),0) AS d, COUNT(*) AS n FROM jw_txns WHERE store_id = ? AND status = 'completed' AND created_at >= ? AND created_at < ?",
    ctx.storeId(),
    range.from,
    range.to,
  )!;
  const sales = rows.map((r) => ({
    goldCode: r.code as string,
    count: r.n as number,
    goldWeightLy: r.ly as number,
    goldAmountMinor: r.gold as number,
    workMinor: r.work as number,
    revenueMinor: r.revenue as number,
    costMinor: r.cost as number,
    grossProfitMinor: (r.revenue as number) - (r.cost as number),
  }));
  const revenue = sales.reduce((a, s) => a + s.revenueMinor, 0);
  const cost = sales.reduce((a, s) => a + s.costMinor, 0);
  return {
    txnCount: disc.n as number,
    sales,
    buybacks: buys.map((b) => ({ goldCode: b.code as string, count: b.n as number, goldWeightLy: b.ly as number, netWeightLy: b.net_ly as number, amountMinor: b.amount as number })),
    revenueMinor: revenue,
    discountMinor: disc.d as number,
    costMinor: cost,
    grossProfitMinor: revenue - (disc.d as number) - cost,
  };
}

// ---------------------------------------------------------------- kiểm kê theo trọng lượng

export function listCounts(ctx: AppContext) {
  return ctx.db
    .all<Row>(
      `SELECT c.*, u.full_name AS user_name, (SELECT COUNT(*) FROM jw_count_lines WHERE count_id = c.id) AS total,
         (SELECT COUNT(*) FROM jw_count_lines WHERE count_id = c.id AND found = 1) AS found
       FROM jw_counts c JOIN users u ON u.id = c.created_by WHERE c.store_id = ? ORDER BY c.created_at DESC LIMIT 200`,
      ctx.storeId(),
    )
    .map((r) => ({ id: r.id as string, docNo: r.doc_no as string, status: r.status as string, createdAt: r.created_at as number, userName: r.user_name as string, total: r.total as number, found: r.found as number, note: r.note as string | null }));
}

/** BR-24: phiếu kiểm kê chụp danh sách món đang trong kho lúc tạo; mỗi lúc chỉ một phiếu nháp. */
export function createCount(ctx: AppContext, actor: Actor, note: string | null) {
  requirePerm(actor, 'inventory.count');
  return ctx.db.tx(() => {
    if (ctx.db.get<Row>("SELECT 1 FROM jw_counts WHERE store_id = ? AND status = 'draft'", ctx.storeId())) {
      throw conflict('COUNT_OPEN', 'Đang có phiếu kiểm kê chưa chốt');
    }
    const id = uuidv7();
    ctx.db.run(
      "INSERT INTO jw_counts(id, store_id, doc_no, status, note, created_by, created_at) VALUES (?,?,?,'draft',?,?,?)",
      id,
      ctx.storeId(),
      ctx.nextDocNo('KK'),
      note,
      actor.userId,
      ctx.now(),
    );
    ctx.db.run(
      "INSERT INTO jw_count_lines(id, count_id, item_id, expected_weight_ly, found) SELECT lower(hex(randomblob(16))), ?, id, gross_weight_ly, 0 FROM jw_items WHERE store_id = ? AND status = 'in_stock'",
      id,
      ctx.storeId(),
    );
    ctx.audit(actor, 'jw_count.create', 'jw_count', id, null);
    return getCount(ctx, id);
  });
}

export function getCount(ctx: AppContext, id: string) {
  const c = ctx.db.get<Row>('SELECT c.*, u.full_name AS user_name FROM jw_counts c JOIN users u ON u.id = c.created_by WHERE c.id = ? AND c.store_id = ?', id, ctx.storeId());
  if (!c) throw notFound('Phiếu kiểm kê');
  const lines = ctx.db
    .all<Row>(
      `SELECT cl.*, i.code, i.name, i.status AS item_status, g.code AS gold_code FROM jw_count_lines cl JOIN jw_items i ON i.id = cl.item_id
       JOIN jw_gold_types g ON g.id = i.gold_type_id WHERE cl.count_id = ? ORDER BY cl.found, i.code`,
      id,
    )
    .map((l) => ({
      itemId: l.item_id as string,
      code: l.code as string,
      name: l.name as string,
      goldCode: l.gold_code as string,
      itemStatus: l.item_status as string,
      expectedWeightLy: l.expected_weight_ly as number,
      found: !!l.found,
      countedWeightLy: l.counted_weight_ly as number | null,
      diffLy: l.found && l.counted_weight_ly !== null ? (l.counted_weight_ly as number) - (l.expected_weight_ly as number) : null,
    }));
  const found = lines.filter((l) => l.found);
  return {
    id: c.id as string,
    docNo: c.doc_no as string,
    status: c.status as 'draft' | 'confirmed' | 'cancelled',
    note: c.note as string | null,
    createdAt: c.created_at as number,
    confirmedAt: c.confirmed_at as number | null,
    userName: c.user_name as string,
    total: lines.length,
    foundCount: found.length,
    missingCount: lines.filter((l) => !l.found && l.itemStatus === 'in_stock').length,
    weightDiffLy: found.reduce((a, l) => a + (l.diffLy ?? 0), 0),
    lines,
  };
}

function draftCount(ctx: AppContext, id: string): Row {
  const c = ctx.db.get<Row>('SELECT * FROM jw_counts WHERE id = ? AND store_id = ?', id, ctx.storeId());
  if (!c) throw notFound('Phiếu kiểm kê');
  if (c.status !== 'draft') throw conflict('COUNT_CLOSED', 'Phiếu kiểm kê đã chốt hoặc đã hủy');
  return c;
}

/** BR-24: quét mã từng món, cân lại trọng lượng (bỏ trống = đúng như sổ). Món không có trong phiếu thì báo. */
export function scanCount(ctx: AppContext, actor: Actor, id: string, code: string, countedWeightLy: number | null | undefined) {
  requirePerm(actor, 'inventory.count');
  return ctx.db.tx(() => {
    draftCount(ctx, id);
    const it = ctx.db.get<Row>('SELECT id, status FROM jw_items WHERE store_id = ? AND code = ?', ctx.storeId(), code.trim().toUpperCase());
    if (!it) throw notFound(`Món mã ${code}`);
    const line = ctx.db.get<Row>('SELECT * FROM jw_count_lines WHERE count_id = ? AND item_id = ?', id, it.id);
    if (!line) throw conflict('NOT_IN_COUNT', `Món ${code} không có trong danh sách kiểm kê (trạng thái: ${it.status})`);
    ctx.db.run('UPDATE jw_count_lines SET found = 1, counted_weight_ly = ? WHERE id = ?', countedWeightLy ?? line.expected_weight_ly, line.id);
    return getCount(ctx, id);
  });
}

/** BR-25: chốt kiểm kê: món thiếu -> mất; lệch trọng lượng -> cập nhật món + sổ vàng; có chênh lệch phải ghi chú. */
export function confirmCount(ctx: AppContext, actor: Actor, id: string, note: string | null) {
  requirePerm(actor, 'inventory.adjust');
  return ctx.db.tx(() => {
    draftCount(ctx, id);
    const cur = getCount(ctx, id);
    const diffs = cur.lines.filter((l) => l.itemStatus === 'in_stock' && (!l.found || (l.diffLy ?? 0) !== 0));
    if (diffs.length && !note?.trim()) throw badRequest('Kiểm kê có chênh lệch, phải ghi chú giải thích');
    const now = ctx.now();
    for (const l of diffs) {
      const it = itemDto(itemRow(ctx, l.itemId));
      if (!l.found) {
        ctx.db.run("UPDATE jw_items SET status = 'lost', out_reason = ?, updated_at = ? WHERE id = ?", `Kiểm kê ${cur.docNo}: không tìm thấy`, now, it.id);
        ledger(ctx, actor, { goldTypeId: it.goldTypeId, direction: 'out', weightLy: it.goldWeightLy, refType: 'count', refId: id, itemId: it.id, note: cur.docNo });
      } else {
        const gross = l.countedWeightLy!;
        if (gross < it.stoneWeightLy || gross <= 0) throw badRequest(`Trọng lượng cân lại của món ${it.code} không hợp lệ`);
        const gold = gross - it.stoneWeightLy;
        ctx.db.run('UPDATE jw_items SET gross_weight_ly = ?, gold_weight_ly = ?, updated_at = ? WHERE id = ?', gross, gold, now, it.id);
        ledger(ctx, actor, {
          goldTypeId: it.goldTypeId,
          direction: gold > it.goldWeightLy ? 'in' : 'out',
          weightLy: Math.abs(gold - it.goldWeightLy),
          refType: 'count',
          refId: id,
          itemId: it.id,
          note: cur.docNo,
        });
      }
    }
    ctx.db.run("UPDATE jw_counts SET status = 'confirmed', note = COALESCE(?, note), confirmed_by = ?, confirmed_at = ? WHERE id = ?", note, actor.userId, now, id);
    ctx.audit(actor, 'jw_count.confirm', 'jw_count', id, { missing: cur.missingCount, weightDiffLy: cur.weightDiffLy, note });
    return getCount(ctx, id);
  });
}

export function cancelCount(ctx: AppContext, actor: Actor, id: string) {
  requirePerm(actor, 'inventory.count');
  return ctx.db.tx(() => {
    draftCount(ctx, id);
    ctx.db.run("UPDATE jw_counts SET status = 'cancelled' WHERE id = ?", id);
    ctx.audit(actor, 'jw_count.cancel', 'jw_count', id, null);
    return getCount(ctx, id);
  });
}

