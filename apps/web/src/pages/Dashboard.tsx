// SPDX-License-Identifier: GPL-3.0-or-later
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api } from '../lib/api.ts';
import { money, qty } from '../lib/format.ts';
import { useApp } from '../lib/store.ts';
import { t, tMsg } from '../lib/i18n.ts';
import { Alert, Badge, Card, Loading, PageHeader, Stat } from '../components/ui.tsx';
import { UpdateButton, type UpdateCheck } from '../components/UpdateButton.tsx';
import { OnboardingChecklist } from '../onboarding/index.ts';
import { TXN_KIND_LABEL, W } from '../components/Weight.tsx';

/** Bảng giá hiện hành + số liệu quầy vàng hôm nay. */
function GoldToday() {
  const can = useApp((s) => s.can);
  const board = useQuery({ queryKey: ['gold-board'], queryFn: () => api.get<any[]>('/jewelry/prices'), refetchInterval: 60_000 });
  const profit = useQuery({ queryKey: ['jw-profit-today'], queryFn: () => api.get<any>('/jewelry/profit'), enabled: can('reports.view'), refetchInterval: 60_000 });
  const p = profit.data;
  const soldLy = p?.sales.reduce((a: number, s: any) => a + s.goldWeightLy, 0) ?? 0;
  const boughtLy = p?.buybacks.reduce((a: number, s: any) => a + s.goldWeightLy, 0) ?? 0;
  const paid = p?.buybacks.reduce((a: number, s: any) => a + s.amountMinor, 0) ?? 0;
  return (
    <div data-tour="dash-gold" className="mb-4 grid gap-4 lg:grid-cols-[1fr_2fr]">
      <Card title={t('Giá vàng hiện hành (đồng / chỉ)')} actions={<Link className="text-sm text-brand-700 underline" to="/gold-prices">{t('Bảng giá')}</Link>}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500">
              <th>{t('Tuổi vàng')}</th>
              <th className="text-right">{t('Mua vào')}</th>
              <th className="text-right">{t('Bán ra')}</th>
            </tr>
          </thead>
          <tbody>
            {board.data?.map((b) => (
              <tr key={b.goldType.id} className="border-t border-slate-100">
                <td className="py-1 font-semibold">{b.goldType.code}</td>
                <td className="text-right tabular">{money(b.current?.buyPerChiMinor)}</td>
                <td className="text-right font-semibold tabular">{money(b.current?.sellPerChiMinor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {p && (
        <div className="grid grid-cols-2 gap-2 lg:gap-4">
          <Stat label={t('Doanh thu bán vàng hôm nay')} value={money(p.revenueMinor - p.discountMinor)} sub={t('{n} giao dịch', { n: p.txnCount })} />
          <Stat label={t('Lãi gộp vàng hôm nay')} value={money(p.grossProfitMinor)} tone="green" />
          <Stat label={t('Vàng bán ra hôm nay')} value={<W ly={soldLy} />} />
          <Stat label={t('Vàng mua lại hôm nay')} value={<W ly={boughtLy} />} sub={money(paid)} />
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const can = useApp((s) => s.can);
  const me = useApp((s) => s.me)!;
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get('/reports/dashboard'), refetchInterval: 60_000 });
  const info = useQuery({ queryKey: ['system-info'], queryFn: () => api.get('/system/info') });
  const upd = useQuery({ queryKey: ['update-check'], queryFn: () => api.get<UpdateCheck>('/system/update-check'), staleTime: 6 * 3600_000 });
  const d = q.data;

  return (
    <div>
      <PageHeader title={t('Xin chào, {name}', { name: me.user.fullName })}>{t('Tổng quan hoạt động hôm nay')}</PageHeader>
      <OnboardingChecklist />
      <div className="mb-4 space-y-2">
        {info.data?.backup?.externalWarning && can('backup.create') && (
          <Alert kind="warn">
            {t('Đã lâu chưa có bản sao lưu ra ổ ngoài/USB. Vào')}{' '}
            <Link className="font-semibold underline" to="/backup">
              {t('Sao lưu')}
            </Link>{' '}
            {t('để cấu hình thư mục sao lưu ngoài.')}
          </Alert>
        )}
        {info.data?.backup?.lastExternalError && can('backup.create') && <Alert kind="error">{t('Sao lưu ra thư mục ngoài lỗi: {error}', { error: tMsg(info.data.backup.lastExternalError) })}</Alert>}
        {upd.data?.newer && (
          <Alert kind="info">
            {t('Có phiên bản mới {version}.', { version: upd.data.latest ?? '' })}{' '}
            <a className="font-semibold underline" href={upd.data.url} target="_blank" rel="noreferrer">
              {t('Xem chi tiết')}
            </a>
            <UpdateButton info={upd.data} />
          </Alert>
        )}
      </div>
      <GoldToday />
      {q.isLoading ? (
        <Loading />
      ) : !d?.today ? (
        <Card>
          <div className="text-slate-600">
            {t('Bạn đang đăng nhập với vai trò thu ngân. Vào')}{' '}
            <Link className="font-semibold text-brand-700 underline" to="/counter">
              {t('Quầy vàng')}
            </Link>{' '}
            {t('để bắt đầu.')}
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {d.gold && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card title={t('Doanh thu bán vàng 7 ngày')}>
                <Bars rows={d.gold.last7} />
              </Card>
              <Card title={t('Giao dịch vàng gần đây')} actions={<Link className="text-sm text-brand-700 underline" to="/jw-txns">{t('Xem tất cả')}</Link>}>
                {d.gold.recent.length === 0 ? (
                  <div className="text-sm text-slate-400">{t('Chưa có giao dịch')}</div>
                ) : (
                  <table className="w-full text-sm">
                    <tbody>
                      {d.gold.recent.map((r: any) => (
                        <tr key={r.id} className="border-b border-slate-100">
                          <td className="py-1.5 tabular text-slate-500">{r.docNo}</td>
                          <td>
                            <Badge color={r.kind === 'sale' ? 'green' : r.kind === 'buyback' ? 'amber' : 'blue'}>{t(TXN_KIND_LABEL[r.kind] ?? r.kind)}</Badge>
                          </td>
                          <td className="truncate">{r.customerName ?? ''}</td>
                          <td className={`text-right font-semibold tabular ${r.netMinor < 0 ? 'text-red-600' : ''}`}>{money(r.netMinor)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Card>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 lg:gap-4 lg:grid-cols-4">
            <Stat label={t('Doanh thu phụ kiện hôm nay')} value={money(d.today.netMinor)} sub={t('{orders} đơn · giảm giá {discount}', { orders: d.today.orders, discount: money(d.today.discountMinor) })} />
            <Stat label={t('Lãi gộp phụ kiện hôm nay')} value={money(d.today.grossProfitMinor)} sub={t('Giá vốn {amount}', { amount: money(d.today.cogsMinor) })} tone="green" />
            <Stat label={t('Bán ghi nợ hôm nay')} value={money(d.today.debtSoldMinor)} sub={t('Tổng nợ khách: {amount}', { amount: money(d.debtTotalMinor) })} />
            <Stat label={t('Đơn hủy hôm nay')} value={d.today.voidedCount} sub={money(d.today.voidedTotalMinor)} tone={d.today.voidedCount ? 'red' : undefined} />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card title={t('Phụ kiện bán chạy hôm nay')}>
              {d.top.length === 0 ? (
                <div className="text-sm text-slate-400">{t('Chưa có đơn hàng')}</div>
              ) : (
                <table className="w-full text-sm">
                  <tbody>
                    {d.top.map((it: any) => (
                      <tr key={it.key} className="border-b border-slate-100">
                        <td className="py-1.5">{it.label}</td>
                        <td className="text-right tabular text-slate-500">{qty(it.qtyMilli)}</td>
                        <td className="text-right font-semibold tabular">{money(it.netMinor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
            <Card title={t('Tiền thu hôm nay theo hình thức')}>
              <div className="space-y-1 text-sm">
                {Object.entries(mergePay(d.today.byPayment, d.gold?.byPayment)).map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <span>{t(({ cash: 'Tiền mặt', bank_transfer: 'Chuyển khoản', card: 'Thẻ' } as Record<string, string>)[k] ?? k)}</span>
                    <span className="tabular">{money(v)}</span>
                  </div>
                ))}
                {!Object.keys(mergePay(d.today.byPayment, d.gold?.byPayment)).length && <div className="text-slate-400">{t('Chưa có')}</div>}
              </div>
            </Card>
            <Card title={t('Phụ kiện sắp hết')}>
              {d.low.length === 0 ? (
                <div className="text-sm text-slate-400">{t('Không có mặt hàng nào hết tồn')}</div>
              ) : (
                <ul className="space-y-1 text-sm">
                  {d.low.map((l: any) => (
                    <li key={l.name} className="flex justify-between">
                      <span>{l.name}</span>
                      <span className="font-semibold text-red-600 tabular">
                        {qty(l.qtyMilli)} {l.unitName}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function mergePay(a: Record<string, number> = {}, b: Record<string, number> = {}) {
  const r: Record<string, number> = { ...a };
  for (const [k, v] of Object.entries(b)) r[k] = (r[k] ?? 0) + v;
  return r;
}

function Bars({ rows }: { rows: { key: string; label: string; netMinor: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.netMinor));
  if (!rows.length) return <div className="text-sm text-slate-400">{t('Chưa có dữ liệu')}</div>;
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.key} className="grid grid-cols-[60px_1fr_130px] items-center gap-2 text-sm">
          <span className="text-slate-500">{r.label}</span>
          <div className="h-4 rounded bg-slate-100">
            <div className="h-4 rounded bg-brand-500" style={{ width: `${(r.netMinor / max) * 100}%` }} />
          </div>
          <span className="text-right tabular">{money(r.netMinor)}</span>
        </div>
      ))}
    </div>
  );
}
