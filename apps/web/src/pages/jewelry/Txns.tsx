// SPDX-License-Identifier: GPL-3.0-or-later
// Danh sách giao dịch vàng: lọc, xem chi tiết (giá đã chốt, người kiểm định, người duyệt), in lại, hủy có lý do.
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Printer, XCircle } from 'lucide-react';
import { api, download, errMsg } from '../../lib/api.ts';
import { toast, useApp } from '../../lib/store.ts';
import { t } from '../../lib/i18n.ts';
import { dt, methodLabel, money } from '../../lib/format.ts';
import { printUrl } from '../../lib/print.ts';
import { Badge, Button, Field, Input, Modal, PageHeader, Select, Table, Textarea } from '../../components/ui.tsx';
import { DateRange, rangeQs, todayRange, type Range } from '../../components/DateRange.tsx';
import { TXN_KIND_LABEL, W } from '../../components/Weight.tsx';

export default function JewelryTxns() {
  const can = useApp((s) => s.can);
  const [range, setRange] = useState<Range>(todayRange());
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [view, setView] = useState<string | null>(null);
  const qs = `${rangeQs(range)}&q=${encodeURIComponent(q)}&kind=${kind}`;
  const list = useQuery({ queryKey: ['jw-txns', qs], queryFn: () => api.get<any[]>(`/jewelry/txns?${qs}`) });
  return (
    <div>
      <PageHeader
        title={t('Giao dịch vàng')}
        actions={
          can('reports.view') && (
            <Button variant="secondary" onClick={() => void download(`/jewelry/txns?${qs}&format=xlsx`, 'giao-dich-vang.xlsx').catch((e) => toast(errMsg(e), 'error'))}>
              <Download size={16} /> Excel
            </Button>
          )
        }
      />
      <div data-tour="txns-filter" className="mb-3 flex flex-wrap items-end gap-2">
        <DateRange value={range} onChange={setRange} />
        <Input className="w-60" placeholder={t('Số phiếu, khách, SĐT, mã món…')} value={q} onChange={(e) => setQ(e.target.value)} />
        <Select className="w-36" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">{t('Mọi loại')}</option>
          {Object.entries(TXN_KIND_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {t(v)}
            </option>
          ))}
        </Select>
      </div>
      <div data-tour="txns-list">
      <Table
        rows={list.data ?? []}
        rowKey={(r) => r.id}
        onRow={(r) => setView(r.id)}
        columns={[
          { key: 'n', header: t('Số phiếu'), primary: true, render: (r) => <span className="font-mono text-xs">{r.docNo}</span> },
          { key: 't', header: t('Thời gian'), render: (r) => dt(r.createdAt) },
          { key: 'k', header: t('Loại'), render: (r) => <Badge color={r.kind === 'sale' ? 'green' : r.kind === 'buyback' ? 'amber' : 'blue'}>{t(TXN_KIND_LABEL[r.kind] ?? r.kind)}</Badge> },
          { key: 'c', header: t('Khách hàng'), render: (r) => [r.customerName, r.customerPhone].filter(Boolean).join(' · ') },
          { key: 'sw', header: t('Vàng bán'), align: 'right', render: (r) => (r.sellWeightLy ? <W ly={r.sellWeightLy} /> : '') },
          { key: 'bw', header: t('Vàng mua'), align: 'right', render: (r) => (r.buyWeightLy ? <W ly={r.buyWeightLy} /> : '') },
          { key: 'v', header: t('Khách trả (+) / tiệm trả (-)'), align: 'right', render: (r) => <span className="font-semibold">{money(r.netMinor)}</span> },
          { key: 'u', header: t('Thu ngân'), render: (r) => r.cashierName },
          { key: 's', header: '', render: (r) => (r.status === 'voided' ? <Badge color="red">{t('Đã hủy')}</Badge> : null) },
        ]}
      />
      </div>
      {view && <TxnView id={view} onClose={() => setView(null)} />}
    </div>
  );
}

export function TxnView({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const tx = useQuery({ queryKey: ['jw-txn', id], queryFn: () => api.get<any>(`/jewelry/txns/${id}`) });
  const [voiding, setVoiding] = useState<string | null>(null);
  const d = tx.data;
  const doVoid = async () => {
    try {
      await api.post(`/jewelry/txns/${id}/void`, { reason: voiding });
      toast(t('Đã hủy giao dịch'));
      setVoiding(null);
      void tx.refetch();
      void qc.invalidateQueries({ queryKey: ['jw-txns'] });
      void qc.invalidateQueries({ queryKey: ['jw-items'] });
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };
  return (
    <Modal
      open
      size="xl"
      onClose={onClose}
      title={d ? `${d.docNo} · ${t(TXN_KIND_LABEL[d.kind] ?? d.kind)}` : t('Giao dịch')}
      footer={
        d && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => void printUrl(`/print/jw-txn/${d.id}?reprint=1`)}>
              <Printer size={16} /> {t('In lại')}
            </Button>
            {d.status === 'completed' && (
              <Button variant="danger" onClick={() => setVoiding('')}>
                <XCircle size={16} /> {t('Hủy giao dịch')}
              </Button>
            )}
          </div>
        )
      }
    >
      {d && (
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div>
              <div className="text-xs text-slate-500">{t('Thời gian')}</div>
              {dt(d.createdAt)}
            </div>
            <div>
              <div className="text-xs text-slate-500">{t('Khách hàng')}</div>
              {[d.customerName, d.customerPhone].filter(Boolean).join(' · ') || '—'}
            </div>
            <div>
              <div className="text-xs text-slate-500">{t('Thu ngân')}</div>
              {d.cashierName}
            </div>
            <div>
              <div className="text-xs text-slate-500">{t('Trạng thái')}</div>
              {d.status === 'voided' ? <Badge color="red">{t('Đã hủy')}</Badge> : <Badge color="green">{t('Hoàn tất')}</Badge>}
            </div>
          </div>
          {d.status === 'voided' && (
            <div className="rounded bg-red-50 p-2">
              {t('Hủy lúc {at} bởi {by}. Lý do: {r}', { at: dt(d.voidedAt), by: d.voidedByName ?? '', r: d.voidReason ?? '' })}
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs text-slate-500">
                  <th className="py-1">{t('Chiều')}</th>
                  <th>{t('Món')}</th>
                  <th>{t('Tuổi')}</th>
                  <th className="text-right">{t('Vàng')}</th>
                  <th className="text-right">{t('Hao hụt')}</th>
                  <th className="text-right">{t('Giá / chỉ (niêm yết)')}</th>
                  <th className="text-right">{t('Công + đá')}</th>
                  <th className="text-right">{t('Thành tiền')}</th>
                </tr>
              </thead>
              <tbody>
                {d.lines.map((l: any, i: number) => (
                  <tr key={i} className="border-t border-slate-100 align-top">
                    <td className="py-1">{l.side === 'sell' ? <Badge color="green">{t('Bán')}</Badge> : <Badge color="amber">{t('Mua')}</Badge>}</td>
                    <td>
                      <span className="font-mono text-xs">{l.itemCode}</span> {l.name}
                      {l.overrideReason && (
                        <div className="text-xs text-amber-700">
                          {t('Sửa giá: {r}', { r: l.overrideReason })}
                          {l.overrideApproverName ? ` · ${t('duyệt: {n}', { n: l.overrideApproverName })}` : ''}
                        </div>
                      )}
                      {l.appraisalNote && (
                        <div className="text-xs text-slate-500">
                          {t('Kiểm định: {n}', { n: l.appraisalNote })}
                          {l.appraiserName ? ` · ${l.appraiserName}` : ''}
                        </div>
                      )}
                    </td>
                    <td>{l.goldTypeCode}</td>
                    <td className="text-right">
                      <W ly={l.goldWeightLy} />
                    </td>
                    <td className="text-right">{l.side === 'buy' ? `${l.lossBp / 100}%` : ''}</td>
                    <td className="text-right tabular">
                      {money(l.pricePerChiMinor)}
                      {l.pricePerChiMinor !== l.listPricePerChiMinor && <div className="text-xs text-slate-500 line-through">{money(l.listPricePerChiMinor)}</div>}
                    </td>
                    <td className="text-right tabular">{l.side === 'sell' ? money(l.laborMinor + l.stoneMinor) : ''}</td>
                    <td className="text-right font-semibold tabular">{money(l.lineTotalMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ml-auto w-full max-w-sm space-y-1">
            {d.sellTotalMinor > 0 && <Row l={t('Tổng bán')} r={money(d.sellTotalMinor)} />}
            {d.discountMinor > 0 && (
              <Row l={`${t('Giảm giá')} (${d.discountReason ?? ''}${d.discountApproverName ? ` · ${t('duyệt: {n}', { n: d.discountApproverName })}` : ''})`} r={`-${money(d.discountMinor)}`} />
            )}
            {d.buyTotalMinor > 0 && <Row l={t('Trừ vàng mua lại')} r={`-${money(d.buyTotalMinor)}`} />}
            <div className="text-base font-semibold">
              <Row l={d.netMinor >= 0 ? t('Khách trả') : t('Tiệm trả khách')} r={money(Math.abs(d.netMinor))} />
            </div>
            {d.payments.map((p: any, i: number) => (
              <Row key={i} l={`${methodLabel(p.method)} · ${p.direction === 'in' ? t('thu') : t('chi')}${p.kind === 'void_refund' ? ` (${t('hoàn do hủy')})` : ''}`} r={money(p.amountMinor)} />
            ))}
          </div>
          {d.note && <div className="rounded bg-slate-50 p-2">{d.note}</div>}
        </div>
      )}
      {voiding !== null && (
        <Modal open size="sm" onClose={() => setVoiding(null)} title={t('Hủy giao dịch')} footer={<Button variant="danger" disabled={voiding.trim().length < 3} onClick={() => void doVoid()}>{t('Xác nhận hủy')}</Button>}>
          <Field label={t('Lý do hủy *')} hint={t('Món bán được trả về kho, vàng mua lại bị loại khỏi kho, tiền được hoàn trong ca đang mở.')}>
            <Textarea autoFocus rows={2} value={voiding} onChange={(e) => setVoiding(e.target.value)} />
          </Field>
        </Modal>
      )}
    </Modal>
  );
}

const Row = ({ l, r }: { l: string; r: string }) => (
  <div className="flex justify-between gap-2">
    <span>{l}</span>
    <span className="tabular">{r}</span>
  </div>
);
