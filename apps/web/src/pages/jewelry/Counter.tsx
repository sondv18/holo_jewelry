// SPDX-License-Identifier: GPL-3.0-or-later
// Quầy vàng: bán món theo mã tem, mua lại vàng của khách, đổi món (tính chênh lệch). Giá lấy từ bảng giá hiện hành
// và chốt khi lưu; nếu bảng giá vừa đổi thì máy chủ từ chối để thu ngân xem lại (BR-11, BR-12).
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, Plus, Printer, ScanLine, Trash2 } from 'lucide-react';
import { buyQuote, formatChi, sellQuote } from '@jewelry/shared';
import { api, ApiError, errMsg, newIdemKey } from '../../lib/api.ts';
import { toast, useApp } from '../../lib/store.ts';
import { t } from '../../lib/i18n.ts';
import { minus, money } from '../../lib/format.ts';
import { printUrl } from '../../lib/print.ts';
import { Alert, Button, Card, Checkbox, Field, Input, Modal, MoneyInput, PageHeader, Select } from '../../components/ui.tsx';
import { W, WeightInput } from '../../components/Weight.tsx';

interface SellRow {
  item: any;
  override: boolean;
  price: number | null;
  reason: string;
}
interface BuyRow {
  key: number;
  name: string;
  goldTypeId: string;
  gross: number | null;
  stone: number;
  lossPct: string;
  override: boolean;
  price: number | null;
  reason: string;
  fromItemCode: string;
  appraisalNote: string;
}

let rowSeq = 0;

export default function Counter() {
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const board = useQuery({ queryKey: ['gold-board'], queryFn: () => api.get<any[]>('/jewelry/prices'), refetchInterval: 30_000 });
  const shift = useQuery({ queryKey: ['shift-current'], queryFn: () => api.get<any>('/shifts/current') });
  const [code, setCode] = useState('');
  const [sells, setSells] = useState<SellRow[]>([]);
  const [buys, setBuys] = useState<BuyRow[]>([]);
  const [cust, setCust] = useState({ name: '', phone: '', doc: '' });
  const [discount, setDiscount] = useState<number>(0);
  const [discountReason, setDiscountReason] = useState('');
  const [method, setMethod] = useState<'cash' | 'bank_transfer' | 'card'>('cash');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<any | null>(null);
  const idem = useRef(newIdemKey());
  const scanRef = useRef<HTMLInputElement>(null);

  const priceOf = (goldTypeId: string) => board.data?.find((b) => b.goldType.id === goldTypeId)?.current ?? null;
  const typeOf = (goldTypeId: string) => board.data?.find((b) => b.goldType.id === goldTypeId)?.goldType;

  const addCode = async () => {
    const c = code.trim();
    if (!c) return;
    try {
      const it = await api.get<any>(`/jewelry/items/by-code/${encodeURIComponent(c)}`);
      if (it.status !== 'in_stock') throw new Error(t('Món {code} không còn trong kho', { code: it.code }));
      if (sells.some((s) => s.item.id === it.id)) throw new Error(t('Món đã có trong phiếu'));
      setSells([...sells, { item: it, override: false, price: null, reason: '' }]);
      setCode('');
    } catch (e) {
      toast(errMsg(e), 'error');
    }
    scanRef.current?.focus();
  };
  const addBuy = () => {
    const g = board.data?.find((b) => b.goldType.code === '18K')?.goldType ?? board.data?.[0]?.goldType;
    setBuys([
      ...buys,
      { key: ++rowSeq, name: t('Vàng cũ'), goldTypeId: g?.id ?? '', gross: null, stone: 0, lossPct: String((g?.buybackLossBp ?? 0) / 100).replace('.', ','), override: false, price: null, reason: '', fromItemCode: '', appraisalNote: '' },
    ]);
  };

  const calc = useMemo(() => {
    const sl = sells.map((s) => {
      const p = priceOf(s.item.goldTypeId);
      const price = s.override ? (s.price ?? 0) : (p?.sellPerChiMinor ?? null);
      const q = price === null ? null : sellQuote({ goldWeightLy: s.item.goldWeightLy, sellPerChiMinor: price, laborMinor: s.item.laborMinor, stoneMinor: s.item.stonePriceMinor });
      return { listPrice: p?.sellPerChiMinor ?? null, price, q };
    });
    const bl = buys.map((b) => {
      const p = priceOf(b.goldTypeId);
      const price = b.override ? (b.price ?? 0) : (p?.buyPerChiMinor ?? null);
      const lossBp = Math.round(Number(b.lossPct.replace(',', '.') || '0') * 100);
      let q = null;
      try {
        q = price === null || !b.gross ? null : buyQuote({ grossWeightLy: b.gross, stoneWeightLy: b.stone, lossBp, buyPerChiMinor: price });
      } catch {
        q = null;
      }
      return { listPrice: p?.buyPerChiMinor ?? null, price, lossBp, q };
    });
    const sellTotal = sl.reduce((a, l) => a + (l.q?.totalMinor ?? 0), 0);
    const work = sl.reduce((a, l) => a + (l.q ? l.q.laborMinor + l.q.stoneMinor : 0), 0);
    const buyTotal = bl.reduce((a, l) => a + (l.q?.amountMinor ?? 0), 0);
    const net = sellTotal - discount - buyTotal;
    const ok = sl.every((l) => l.q) && bl.every((l) => l.q) && (sells.length > 0 || buys.length > 0);
    return { sl, bl, sellTotal, work, buyTotal, net, ok };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sells, buys, discount, board.data]);

  const reset = () => {
    setSells([]);
    setBuys([]);
    setCust({ name: '', phone: '', doc: '' });
    setDiscount(0);
    setDiscountReason('');
    setNote('');
    setMethod('cash');
    idem.current = newIdemKey();
  };

  const submit = async () => {
    setBusy(true);
    try {
      const body = {
        customerName: cust.name || null,
        customerPhone: cust.phone || null,
        customerDoc: cust.doc || null,
        sell: sells.map((s, i) => ({ itemId: s.item.id, pricePerChiMinor: calc.sl[i]!.price ?? 0, override: s.override, overrideReason: s.reason || null })),
        buy: buys.map((b, i) => ({
          name: b.name,
          goldTypeId: b.goldTypeId,
          grossWeightLy: b.gross ?? 0,
          stoneWeightLy: b.stone,
          lossBp: calc.bl[i]!.lossBp,
          pricePerChiMinor: calc.bl[i]!.price ?? 0,
          override: b.override,
          overrideReason: b.reason || null,
          fromItemCode: b.fromItemCode || null,
          appraisalNote: b.appraisalNote,
        })),
        discountMinor: discount,
        discountReason: discountReason || null,
        payments: calc.net === 0 ? [] : [{ method, amountMinor: Math.abs(calc.net) }],
        note: note || null,
      };
      const r = await api.post<any>('/jewelry/txns', body, { headers: { 'Idempotency-Key': idem.current } });
      setDone(r);
      reset();
      void qc.invalidateQueries({ queryKey: ['jw-items'] });
      void qc.invalidateQueries({ queryKey: ['shift-current'] });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'PRICE_CHANGED') {
        void board.refetch();
        toast(t('Bảng giá vừa thay đổi, đã tải giá mới. Kiểm tra lại trước khi chốt.'), 'error');
      } else toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  const noShift = shift.isSuccess && !shift.data;
  return (
    <div>
      <PageHeader title={t('Quầy vàng')} />
      {noShift && (
        <Alert kind="warn">
          {t('Chưa mở ca. Mở ca trước khi giao dịch.')}{' '}
          <Link data-tour="counter-open-shift" className="font-semibold underline" to="/shifts">
            {t('Mở ca')}
          </Link>
        </Alert>
      )}
      <div className="mt-3 grid gap-4 xl:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {can('jewelry.sell') && (
            <Card title={<span className="flex items-center gap-2"><ArrowUpRight size={18} className="text-emerald-600" /> {t('Bán ra')}</span>}>
              <div data-tour="counter-scan" className="mb-3 flex gap-2">
                <Input
                  ref={scanRef}
                  autoFocus
                  className="w-72"
                  placeholder={t('Quét hoặc gõ mã tem rồi Enter')}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void addCode();
                  }}
                />
                <Button variant="secondary" onClick={() => void addCode()}>
                  <ScanLine size={16} /> {t('Thêm')}
                </Button>
              </div>
              {sells.length === 0 && <div className="py-4 text-center text-sm text-slate-400">{t('Chưa có món bán')}</div>}
              {sells.map((s, i) => {
                const c = calc.sl[i]!;
                return (
                  <div key={s.item.id} className="mb-2 rounded-lg border border-slate-200 p-3 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold">
                          <span className="font-mono text-xs text-slate-500">{s.item.code}</span> {s.item.name}
                        </div>
                        <div className="text-slate-600">
                          {s.item.goldCode} · {t('tổng')} <W ly={s.item.grossWeightLy} />
                          {s.item.stoneWeightLy > 0 && (
                            <>
                              {' '}
                              · {t('đá')} <W ly={s.item.stoneWeightLy} />
                            </>
                          )}{' '}
                          · {t('vàng')} <W ly={s.item.goldWeightLy} />
                        </div>
                      </div>
                      <button className="text-slate-400 hover:text-red-600" onClick={() => setSells(sells.filter((_, j) => j !== i))} aria-label={t('Xóa')}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="mt-1 grid grid-cols-2 gap-x-4 sm:grid-cols-4">
                      <span>
                        {t('Giá / chỉ')}: <b>{money(c.price)}</b>
                      </span>
                      <span>
                        {t('Vàng')}: {money(c.q?.goldAmountMinor)}
                      </span>
                      <span>
                        {t('Công + đá')}: {money(s.item.laborMinor + s.item.stonePriceMinor)}
                      </span>
                      <span className="text-right font-semibold">{money(c.q?.totalMinor)}</span>
                    </div>
                    {c.listPrice === null && <div className="text-red-600">{t('Chưa có giá cho tuổi vàng này')}</div>}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Checkbox checked={s.override} onChange={(v) => setSells(sells.map((x, j) => (j === i ? { ...x, override: v, price: v ? c.listPrice : null } : x)))} label={t('Sửa giá / chỉ')} />
                      {s.override && (
                        <>
                          <MoneyInput className="w-36" value={s.price} onChange={(v) => setSells(sells.map((x, j) => (j === i ? { ...x, price: v } : x)))} />
                          <Input className="w-56" placeholder={t('Lý do sửa giá *')} value={s.reason} onChange={(e) => setSells(sells.map((x, j) => (j === i ? { ...x, reason: e.target.value } : x)))} />
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </Card>
          )}

          {can('jewelry.buyback') && (
            <div data-tour="counter-buyback">
            <Card
              title={<span className="flex items-center gap-2"><ArrowDownLeft size={18} className="text-amber-600" /> {t('Mua lại vàng của khách')}</span>}
              actions={
                <Button size="sm" variant="secondary" onClick={addBuy}>
                  <Plus size={14} /> {t('Thêm món mua lại')}
                </Button>
              }
            >
              {buys.length === 0 && <div className="py-4 text-center text-sm text-slate-400">{t('Chưa có vàng mua lại')}</div>}
              {buys.map((b, i) => {
                const c = calc.bl[i]!;
                const set = (p: Partial<BuyRow>) => setBuys(buys.map((x, j) => (j === i ? { ...x, ...p } : x)));
                return (
                  <div key={b.key} className="mb-2 rounded-lg border border-amber-200 p-3 text-sm">
                    <div className="grid gap-2 sm:grid-cols-4">
                      <Field label={t('Mô tả')} className="sm:col-span-2">
                        <Input value={b.name} onChange={(e) => set({ name: e.target.value })} />
                      </Field>
                      <Field label={t('Tuổi vàng')}>
                        <Select
                          value={b.goldTypeId}
                          onChange={(e) => {
                            const g = typeOf(e.target.value);
                            set({ goldTypeId: e.target.value, lossPct: String((g?.buybackLossBp ?? 0) / 100).replace('.', ',') });
                          }}
                        >
                          {board.data?.map((x) => (
                            <option key={x.goldType.id} value={x.goldType.id}>
                              {x.goldType.code}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label={t('Mã món của tiệm (nếu có)')}>
                        <Input value={b.fromItemCode} onChange={(e) => set({ fromItemCode: e.target.value.toUpperCase() })} />
                      </Field>
                      <Field label={t('Trọng lượng tổng')}>
                        <WeightInput value={b.gross} onChange={(v) => set({ gross: v })} />
                      </Field>
                      <Field label={t('Trọng lượng đá')}>
                        <WeightInput allowZero value={b.stone} onChange={(v) => set({ stone: v ?? 0 })} />
                      </Field>
                      <Field label={t('Hao hụt (%)')}>
                        <Input inputMode="decimal" value={b.lossPct} onChange={(e) => set({ lossPct: e.target.value })} />
                      </Field>
                      <Field label={t('Giá mua / chỉ')}>
                        {b.override ? <MoneyInput value={b.price} onChange={(v) => set({ price: v })} /> : <div className="pt-2 font-semibold">{money(c.price)}</div>}
                      </Field>
                      <Field label={t('Kết quả kiểm định *')} className="sm:col-span-3" hint={t('Thợ kiểm định ghi cách thử và tuổi vàng thực tế')}>
                        <Input value={b.appraisalNote} onChange={(e) => set({ appraisalNote: e.target.value })} placeholder={t('VD: thử axit, đạt 18K, không pha')} />
                      </Field>
                      <div className="flex items-end justify-end">
                        <button className="text-slate-400 hover:text-red-600" onClick={() => setBuys(buys.filter((_, j) => j !== i))} aria-label={t('Xóa')}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Checkbox checked={b.override} onChange={(v) => set({ override: v, price: v ? c.listPrice : null })} label={t('Sửa giá mua')} />
                      {(b.override || (typeOf(b.goldTypeId) && c.lossBp < typeOf(b.goldTypeId)!.buybackLossBp)) && (
                        <Input className="w-64" placeholder={t('Lý do sửa giá / giảm hao hụt *')} value={b.reason} onChange={(e) => set({ reason: e.target.value })} />
                      )}
                      <span className="ml-auto">
                        {c.q && (
                          <>
                            {t('Vàng tính tiền')} <W ly={c.q.netWeightLy} /> ({t('trừ')} {formatChi(c.q.lossWeightLy)} {t('chỉ')}) = <b>{money(c.q.amountMinor)}</b>
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </Card>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div data-tour="counter-customer">
          <Card title={t('Khách hàng')}>
            <div className="space-y-2">
              <Field label={buys.length ? t('Họ tên *') : t('Họ tên')}>
                <Input value={cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })} />
              </Field>
              <Field label={buys.length ? t('Số điện thoại *') : t('Số điện thoại')}>
                <Input inputMode="tel" value={cust.phone} onChange={(e) => setCust({ ...cust, phone: e.target.value })} />
              </Field>
              {buys.length > 0 && (
                <Field label={t('Ghi chú giấy tờ người bán')} hint={t('Theo yêu cầu pháp lý nơi cửa hàng hoạt động')}>
                  <Input value={cust.doc} onChange={(e) => setCust({ ...cust, doc: e.target.value })} />
                </Field>
              )}
            </div>
          </Card>
          </div>
          <div data-tour="counter-pay">
          <Card title={t('Thanh toán')}>
            <div className="space-y-2 text-sm">
              <Row l={t('Tổng bán')} r={money(calc.sellTotal)} />
              {sells.length > 0 && (
                <>
                  <Field label={t('Giảm giá (trên tiền công + đá, tối đa {m})', { m: money(calc.work) })}>
                    <MoneyInput value={discount} onChange={(v) => setDiscount(v ?? 0)} />
                  </Field>
                  {discount > 0 && <Input placeholder={t('Lý do giảm giá *')} value={discountReason} onChange={(e) => setDiscountReason(e.target.value)} />}
                </>
              )}
              <Row l={t('Trừ vàng mua lại')} r={minus(calc.buyTotal)} />
              <div className={`rounded-lg p-3 text-lg font-semibold ${calc.net >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
                <Row l={calc.net >= 0 ? t('Khách trả') : t('Tiệm trả khách')} r={money(Math.abs(calc.net))} />
              </div>
              {calc.net !== 0 && (
                <Field label={t('Hình thức')}>
                  <Select value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
                    <option value="cash">{t('Tiền mặt')}</option>
                    <option value="bank_transfer">{t('Chuyển khoản')}</option>
                    {calc.net > 0 && <option value="card">{t('Thẻ')}</option>}
                  </Select>
                </Field>
              )}
              <Field label={t('Ghi chú')}>
                <Input value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
              <Button size="lg" className="w-full" loading={busy} disabled={!calc.ok || noShift || calc.net < 0 && method === 'card'} onClick={() => void submit()}>
                {t('Chốt giao dịch')}
              </Button>
              {(sells.length > 0 || buys.length > 0) && (
                <Button variant="ghost" className="w-full" onClick={reset}>
                  {t('Làm lại')}
                </Button>
              )}
            </div>
          </Card>
          </div>
        </div>
      </div>
      {done && (
        <Modal
          open
          size="sm"
          onClose={() => setDone(null)}
          title={t('Đã chốt giao dịch {no}', { no: done.docNo })}
          footer={
            <Button onClick={() => void printUrl(`/print/jw-txn/${done.id}`).then(() => setDone(null))}>
              <Printer size={16} /> {t('In phiếu')}
            </Button>
          }
        >
          <div className="text-center text-2xl font-semibold">
            {done.netMinor >= 0 ? t('Khách trả') : t('Tiệm trả khách')}: {money(Math.abs(done.netMinor))}
          </div>
        </Modal>
      )}
    </div>
  );
}

const Row = ({ l, r }: { l: string; r: string }) => (
  <div className="flex justify-between gap-2">
    <span>{l}</span>
    <span className="tabular">{r}</span>
  </div>
);
