// SPDX-License-Identifier: GPL-3.0-or-later
// Sổ vàng & báo cáo vàng: tồn theo tuổi vàng (định giá theo giá hiện hành), sổ nhập / xuất theo trọng lượng, lãi gộp.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { api, download, errMsg } from '../../lib/api.ts';
import { toast, useApp } from '../../lib/store.ts';
import { t } from '../../lib/i18n.ts';
import { dt, money } from '../../lib/format.ts';
import { Button, Card, PageHeader, Select, Stat, Table, Tabs } from '../../components/ui.tsx';
import { DateRange, rangeQs, todayRange, type Range } from '../../components/DateRange.tsx';
import { KIND_LABEL, REF_LABEL, W } from '../../components/Weight.tsx';

export default function GoldReports() {
  const can = useApp((s) => s.can);
  const [tab, setTab] = useState<'stock' | 'ledger' | 'profit'>('stock');
  return (
    <div>
      <PageHeader title={t('Sổ vàng & báo cáo')} />
      <div data-tour="ledger-tabs">
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'stock', label: t('Tồn kho vàng') },
          { value: 'ledger', label: t('Sổ vàng nhập / xuất') },
          ...(can('reports.view') ? [{ value: 'profit' as const, label: t('Lãi gộp') }] : []),
        ]}
      />
      </div>
      <div data-tour="ledger-body" className="mt-3">
        {tab === 'stock' && <Stock />}
        {tab === 'ledger' && <Ledger />}
        {tab === 'profit' && <Profit />}
      </div>
    </div>
  );
}

function Stock() {
  const can = useApp((s) => s.can);
  const s = useQuery({ queryKey: ['jw-stock'], queryFn: () => api.get<any[]>('/jewelry/stock') });
  const rows = s.data ?? [];
  const sum = (k: string) => rows.reduce((a, r) => a + (r[k] ?? 0), 0);
  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('Số món trong kho')} value={sum('count')} />
        <Stat label={t('Tổng trọng lượng vàng')} value={<W ly={sum('goldWeightLy')} />} />
        {can('reports.view') && <Stat label={t('Giá vốn tồn')} value={money(sum('costMinor'))} />}
        <Stat label={t('Giá trị theo giá mua vào')} value={money(sum('buyValueMinor'))} />
      </div>
      <Table
        rows={rows}
        rowKey={(r) => r.goldTypeId + r.kind}
        columns={[
          { key: 'g', header: t('Tuổi vàng'), primary: true, render: (r) => <b>{r.goldCode}</b> },
          { key: 'k', header: t('Loại'), render: (r) => t(KIND_LABEL[r.kind] ?? r.kind) },
          { key: 'n', header: t('Số món'), align: 'right', render: (r) => r.count },
          { key: 'gw', header: t('Tổng'), align: 'right', render: (r) => <W ly={r.grossWeightLy} /> },
          { key: 'w', header: t('Vàng'), align: 'right', render: (r) => <W ly={r.goldWeightLy} /> },
          ...(can('reports.view') ? [{ key: 'c', header: t('Giá vốn'), align: 'right' as const, render: (r: any) => money(r.costMinor) }] : []),
          { key: 'b', header: t('Theo giá mua vào'), align: 'right', render: (r) => money(r.buyValueMinor) },
          { key: 's', header: t('Theo giá bán (gồm công, đá)'), align: 'right', render: (r) => money(r.sellValueMinor) },
        ]}
      />
    </>
  );
}

function Ledger() {
  const [range, setRange] = useState<Range>(todayRange());
  const [gold, setGold] = useState('');
  const types = useQuery({ queryKey: ['gold-types'], queryFn: () => api.get<any[]>('/jewelry/gold-types') });
  const qs = `${rangeQs(range)}${gold ? `&goldTypeId=${gold}` : ''}`;
  const r = useQuery({ queryKey: ['jw-ledger', qs], queryFn: () => api.get<any>(`/jewelry/ledger?${qs}`) });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <DateRange value={range} onChange={setRange} />
        <Select className="w-40" value={gold} onChange={(e) => setGold(e.target.value)}>
          <option value="">{t('Tất cả tuổi vàng')}</option>
          {types.data?.map((g) => (
            <option key={g.id} value={g.id}>
              {g.code}
            </option>
          ))}
        </Select>
        <Button variant="secondary" onClick={() => void download(`/jewelry/ledger?${qs}&format=xlsx`, 'so-vang.xlsx').catch((e) => toast(errMsg(e), 'error'))}>
          <Download size={16} /> Excel
        </Button>
      </div>
      <Card title={t('Tổng hợp theo tuổi vàng')}>
        <Table
          rows={(r.data?.summary ?? []).filter((s: any) => s.openingLy || s.inLy || s.outLy)}
          rowKey={(s: any) => s.goldTypeId}
          columns={[
            { key: 'g', header: t('Tuổi vàng'), primary: true, render: (s: any) => <b>{s.goldCode}</b> },
            { key: 'o', header: t('Tồn đầu'), align: 'right', render: (s: any) => <W ly={s.openingLy} /> },
            { key: 'i', header: t('Nhập'), align: 'right', render: (s: any) => <span className="text-emerald-700"><W ly={s.inLy} /></span> },
            { key: 'x', header: t('Xuất'), align: 'right', render: (s: any) => <span className="text-red-700"><W ly={s.outLy} /></span> },
            { key: 'c', header: t('Tồn cuối'), align: 'right', render: (s: any) => <b><W ly={s.closingLy} /></b> },
          ]}
        />
      </Card>
      <Card title={t('Chi tiết')}>
        <Table
          rows={r.data?.entries ?? []}
          rowKey={(e: any) => `${e.at}-${e.itemCode}-${e.refType}-${e.direction}-${e.weightLy}`}
          columns={[
            { key: 't', header: t('Thời gian'), render: (e: any) => dt(e.at) },
            { key: 'g', header: t('Tuổi vàng'), render: (e: any) => e.goldCode },
            { key: 'r', header: t('Nghiệp vụ'), primary: true, render: (e: any) => t(REF_LABEL[e.refType] ?? e.refType) },
            { key: 'm', header: t('Món'), render: (e: any) => [e.itemCode, e.itemName].filter(Boolean).join(' ') },
            { key: 'i', header: t('Nhập'), align: 'right', render: (e: any) => (e.direction === 'in' ? <W ly={e.weightLy} /> : '') },
            { key: 'o', header: t('Xuất'), align: 'right', render: (e: any) => (e.direction === 'out' ? <W ly={e.weightLy} /> : '') },
            { key: 'n', header: t('Ghi chú'), render: (e: any) => e.note ?? '' },
            { key: 'u', header: t('Người làm'), render: (e: any) => e.userName ?? '' },
          ]}
        />
      </Card>
    </div>
  );
}

function Profit() {
  const [range, setRange] = useState<Range>(todayRange());
  const r = useQuery({ queryKey: ['jw-profit', range], queryFn: () => api.get<any>(`/jewelry/profit?${rangeQs(range)}`) });
  const d = r.data;
  return (
    <div className="space-y-3">
      <DateRange value={range} onChange={setRange} />
      {d && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label={t('Doanh thu bán vàng')} value={money(d.revenueMinor)} sub={t('{n} giao dịch', { n: d.txnCount })} />
            <Stat label={t('Giảm giá')} value={money(d.discountMinor)} />
            <Stat label={t('Giá vốn món đã bán')} value={money(d.costMinor)} />
            <Stat label={t('Lãi gộp')} value={money(d.grossProfitMinor)} tone={d.grossProfitMinor >= 0 ? 'green' : 'red'} />
          </div>
          <Card title={t('Bán ra theo tuổi vàng')}>
            <Table
              rows={d.sales}
              rowKey={(s: any) => s.goldCode}
              columns={[
                { key: 'g', header: t('Tuổi vàng'), primary: true, render: (s: any) => <b>{s.goldCode}</b> },
                { key: 'n', header: t('Số món'), align: 'right', render: (s: any) => s.count },
                { key: 'w', header: t('Vàng'), align: 'right', render: (s: any) => <W ly={s.goldWeightLy} /> },
                { key: 'a', header: t('Tiền vàng'), align: 'right', render: (s: any) => money(s.goldAmountMinor) },
                { key: 'k', header: t('Công + đá'), align: 'right', render: (s: any) => money(s.workMinor) },
                { key: 'r', header: t('Doanh thu'), align: 'right', render: (s: any) => money(s.revenueMinor) },
                { key: 'c', header: t('Giá vốn'), align: 'right', render: (s: any) => money(s.costMinor) },
                { key: 'p', header: t('Lãi gộp (chưa trừ giảm giá)'), align: 'right', render: (s: any) => money(s.grossProfitMinor) },
              ]}
            />
          </Card>
          <Card title={t('Mua lại theo tuổi vàng')}>
            <Table
              rows={d.buybacks}
              rowKey={(s: any) => s.goldCode}
              columns={[
                { key: 'g', header: t('Tuổi vàng'), primary: true, render: (s: any) => <b>{s.goldCode}</b> },
                { key: 'n', header: t('Số món'), align: 'right', render: (s: any) => s.count },
                { key: 'w', header: t('Vàng nhận'), align: 'right', render: (s: any) => <W ly={s.goldWeightLy} /> },
                { key: 'nw', header: t('Vàng tính tiền'), align: 'right', render: (s: any) => <W ly={s.netWeightLy} /> },
                { key: 'a', header: t('Tiền đã trả'), align: 'right', render: (s: any) => money(s.amountMinor) },
              ]}
            />
          </Card>
        </>
      )}
    </div>
  );
}
