// SPDX-License-Identifier: GPL-3.0-or-later
// Bảng giá vàng: giá hiện hành, cập nhật nhiều lần trong ngày (có lịch sử), tuổi vàng, màn hình bảng giá cho khách xem.
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Maximize2, Pencil, Plus, RefreshCw } from 'lucide-react';
import { api, download, errMsg } from '../../lib/api.ts';
import { toast, useApp } from '../../lib/store.ts';
import { t } from '../../lib/i18n.ts';
import { dt, money } from '../../lib/format.ts';
import { Alert, Badge, Button, Card, Checkbox, Field, Input, Modal, MoneyInput, PageHeader, Select, Table, Tabs } from '../../components/ui.tsx';
import { LocalDateTimeInput } from '../../components/TimeInput.tsx';
import { DateRange, rangeQs, todayRange, type Range } from '../../components/DateRange.tsx';

export default function GoldPrices() {
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const [tab, setTab] = useState<'board' | 'history' | 'types'>('board');
  const board = useQuery({ queryKey: ['gold-board'], queryFn: () => api.get<any[]>('/jewelry/prices'), refetchInterval: 30_000 });
  const [edit, setEdit] = useState<Record<string, { buy: number | null; sell: number | null }> | null>(null);
  const [when, setWhen] = useState('');
  const [note, setNote] = useState('');
  const [show, setShow] = useState(false);

  const openEdit = () => {
    const m: Record<string, { buy: number | null; sell: number | null }> = {};
    for (const b of board.data ?? []) m[b.goldType.id] = { buy: b.current?.buyPerChiMinor ?? null, sell: b.current?.sellPerChiMinor ?? null };
    setEdit(m);
    setWhen('');
    setNote('');
  };
  const save = async () => {
    try {
      const prices = Object.entries(edit!)
        .filter(([id, v]) => {
          const cur = board.data?.find((b) => b.goldType.id === id)?.current;
          return v.buy !== null && v.sell !== null && (!cur || cur.buyPerChiMinor !== v.buy || cur.sellPerChiMinor !== v.sell);
        })
        .map(([goldTypeId, v]) => ({ goldTypeId, buyPerChiMinor: v.buy!, sellPerChiMinor: v.sell! }));
      if (!prices.length) return toast(t('Chưa thay đổi giá nào'), 'error');
      await api.post('/jewelry/prices', { prices, note: note || null, effectiveAt: when ? new Date(when).getTime() : null });
      toast(t('Đã cập nhật bảng giá'));
      setEdit(null);
      void qc.invalidateQueries({ queryKey: ['gold-board'] });
      void qc.invalidateQueries({ queryKey: ['gold-history'] });
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title={t('Bảng giá vàng')}
        actions={
          <>
            <Button data-tour="gold-display" variant="secondary" onClick={() => setShow(true)}>
              <Maximize2 size={16} /> {t('Màn hình bảng giá')}
            </Button>
            {can('gold.price') && (
              <Button data-tour="gold-update" onClick={openEdit}>
                <RefreshCw size={16} /> {t('Cập nhật giá')}
              </Button>
            )}
          </>
        }
      />
      <div data-tour="gold-tabs">
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'board', label: t('Giá hiện hành') },
          { value: 'history', label: t('Lịch sử giá') },
          { value: 'types', label: t('Tuổi vàng') },
        ]}
      />
      </div>
      <div className="mt-3">
        {tab === 'board' && (
          <>
            <Alert kind="info">{t('Giá tính theo một chỉ (3,75 g). Giá trong phần mềm do cửa hàng tự nhập, không phải nguồn giá vàng chính thức.')}</Alert>
            <div data-tour="gold-board" className="mt-3">
              <Table
                rows={board.data ?? []}
                rowKey={(r) => r.goldType.id}
                columns={[
                  { key: 'c', header: t('Tuổi vàng'), primary: true, render: (r) => <span className="font-semibold">{r.goldType.code}</span> },
                  { key: 'n', header: t('Tên'), render: (r) => r.goldType.name },
                  { key: 'b', header: t('Mua vào / chỉ'), align: 'right', render: (r) => money(r.current?.buyPerChiMinor) },
                  { key: 's', header: t('Bán ra / chỉ'), align: 'right', render: (r) => <span className="font-semibold">{money(r.current?.sellPerChiMinor)}</span> },
                  { key: 'e', header: t('Hiệu lực từ'), render: (r) => (r.current ? dt(r.current.effectiveAt) : <Badge color="red">{t('Chưa có giá')}</Badge>) },
                  {
                    key: 'n2',
                    header: t('Giá hẹn giờ'),
                    render: (r) => (r.scheduled ? `${money(r.scheduled.sellPerChiMinor)} (${dt(r.scheduled.effectiveAt)})` : ''),
                  },
                ]}
              />
            </div>
          </>
        )}
        {tab === 'history' && <History types={board.data?.map((b) => b.goldType) ?? []} />}
        {tab === 'types' && <GoldTypes />}
      </div>

      {edit && (
        <Modal
          open
          size="lg"
          onClose={() => setEdit(null)}
          title={t('Cập nhật bảng giá')}
          footer={<Button data-tour="gold-save" onClick={() => void save()}>{t('Lưu bảng giá')}</Button>}
        >
          <div className="space-y-3">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="py-1">{t('Tuổi vàng')}</th>
                  <th className="py-1 text-right">{t('Mua vào / chỉ')}</th>
                  <th className="py-1 text-right">{t('Bán ra / chỉ')}</th>
                </tr>
              </thead>
              <tbody>
                {(board.data ?? []).map((b) => (
                  <tr key={b.goldType.id}>
                    <td className="py-1 pr-2 font-medium">{b.goldType.code}</td>
                    <td className="py-1 pr-2">
                      <MoneyInput value={edit[b.goldType.id]?.buy ?? null} onChange={(v) => setEdit({ ...edit, [b.goldType.id]: { ...edit[b.goldType.id]!, buy: v } })} />
                    </td>
                    <td className="py-1">
                      <MoneyInput value={edit[b.goldType.id]?.sell ?? null} onChange={(v) => setEdit({ ...edit, [b.goldType.id]: { ...edit[b.goldType.id]!, sell: v } })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t('Hiệu lực từ')} hint={t('Bỏ trống = áp dụng ngay. Không đặt lùi về quá khứ.')}>
                <LocalDateTimeInput value={when} onChange={setWhen} />
              </Field>
              <Field label={t('Ghi chú')}>
                <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('VD: cập nhật theo giá đầu ngày')} />
              </Field>
            </div>
            <Alert kind="warn">{t('Giao dịch đã chốt giữ nguyên giá lúc chốt. Giá mới chỉ áp dụng cho giao dịch sau thời điểm hiệu lực.')}</Alert>
          </div>
        </Modal>
      )}
      {show && <PriceScreen rows={board.data ?? []} onClose={() => setShow(false)} />}
    </div>
  );
}

function History({ types }: { types: any[] }) {
  const [range, setRange] = useState<Range>(todayRange());
  const [gold, setGold] = useState('');
  const qs = `${rangeQs(range)}${gold ? `&goldTypeId=${gold}` : ''}`;
  const h = useQuery({ queryKey: ['gold-history', qs], queryFn: () => api.get<any[]>(`/jewelry/prices/history?${qs}`) });
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <DateRange value={range} onChange={setRange} />
        <Select value={gold} onChange={(e) => setGold(e.target.value)} className="w-40">
          <option value="">{t('Tất cả tuổi vàng')}</option>
          {types.map((g) => (
            <option key={g.id} value={g.id}>
              {g.code}
            </option>
          ))}
        </Select>
        <Button variant="secondary" onClick={() => void download(`/jewelry/prices/history?${qs}&format=xlsx`, 'lich-su-gia.xlsx').catch((e) => toast(errMsg(e), 'error'))}>
          <Download size={16} /> Excel
        </Button>
      </div>
      <Table
        rows={h.data ?? []}
        rowKey={(r) => r.id}
        columns={[
          { key: 'e', header: t('Hiệu lực'), primary: true, render: (r) => dt(r.effectiveAt) },
          { key: 'g', header: t('Tuổi vàng'), render: (r) => r.goldCode },
          { key: 'b', header: t('Mua vào / chỉ'), align: 'right', render: (r) => money(r.buyPerChiMinor) },
          { key: 's', header: t('Bán ra / chỉ'), align: 'right', render: (r) => money(r.sellPerChiMinor) },
          { key: 'u', header: t('Người cập nhật'), render: (r) => r.userName },
          { key: 'c', header: t('Lúc nhập'), render: (r) => dt(r.createdAt) },
          { key: 'n', header: t('Ghi chú'), render: (r) => r.note ?? '' },
        ]}
      />
    </div>
  );
}

function GoldTypes() {
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const list = useQuery({ queryKey: ['gold-types'], queryFn: () => api.get<any[]>('/jewelry/gold-types') });
  const [edit, setEdit] = useState<any | null>(null);
  const save = async () => {
    try {
      const body = { code: edit.code, name: edit.name, metal: edit.metal, purity: Number(edit.purity), buybackLossBp: Math.round(Number(String(edit.lossPct).replace(',', '.')) * 100), sort: Number(edit.sort ?? 0), active: edit.active ?? true };
      if (edit.id) await api.put(`/jewelry/gold-types/${edit.id}`, body);
      else await api.post('/jewelry/gold-types', body);
      toast(t('Đã lưu tuổi vàng'));
      setEdit(null);
      void qc.invalidateQueries({ queryKey: ['gold-types'] });
      void qc.invalidateQueries({ queryKey: ['gold-board'] });
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };
  return (
    <Card
      title={t('Tuổi vàng / chất liệu')}
      actions={
        can('settings.manage') && (
          <Button size="sm" onClick={() => setEdit({ code: '', name: '', metal: 'gold', purity: 7500, lossPct: '3', sort: 10, active: true })}>
            <Plus size={14} /> {t('Thêm')}
          </Button>
        )
      }
    >
      <Table
        rows={list.data ?? []}
        rowKey={(r) => r.id}
        onRow={can('settings.manage') ? (r) => setEdit({ ...r, lossPct: String(r.buybackLossBp / 100).replace('.', ',') }) : undefined}
        columns={[
          { key: 'c', header: t('Mã'), primary: true, render: (r) => <span className="font-semibold">{r.code}</span> },
          { key: 'n', header: t('Tên'), render: (r) => r.name },
          { key: 'm', header: t('Kim loại'), render: (r) => (r.metal === 'gold' ? t('Vàng') : t('Bạc')) },
          { key: 'p', header: t('Hàm lượng'), align: 'right', render: (r) => `${(r.purity / 100).toFixed(2).replace('.', ',')}%` },
          { key: 'l', header: t('Hao hụt khi mua lại'), align: 'right', render: (r) => `${(r.buybackLossBp / 100).toString().replace('.', ',')}%` },
          { key: 'a', header: '', render: (r) => (!r.active ? <Badge>{t('Ngừng')}</Badge> : can('settings.manage') ? <Pencil size={14} className="text-slate-400" /> : null) },
        ]}
      />
      {edit && (
        <Modal open onClose={() => setEdit(null)} title={edit.id ? t('Sửa tuổi vàng') : t('Thêm tuổi vàng')} footer={<Button onClick={() => void save()} disabled={!edit.code?.trim() || !edit.name?.trim()}>{t('Lưu')}</Button>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('Mã *')}>
              <Input value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} />
            </Field>
            <Field label={t('Kim loại')}>
              <Select value={edit.metal} onChange={(e) => setEdit({ ...edit, metal: e.target.value })}>
                <option value="gold">{t('Vàng')}</option>
                <option value="silver">{t('Bạc')}</option>
              </Select>
            </Field>
            <Field label={t('Tên *')} className="sm:col-span-2">
              <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </Field>
            <Field label={t('Hàm lượng (phần vạn)')} hint={t('VD: 9999, 18K = 7500, bạc 925 = 9250')}>
              <Input inputMode="numeric" value={edit.purity} onChange={(e) => setEdit({ ...edit, purity: e.target.value.replace(/\D/g, '') })} />
            </Field>
            <Field label={t('Hao hụt mặc định khi mua lại (%)')}>
              <Input inputMode="decimal" value={edit.lossPct} onChange={(e) => setEdit({ ...edit, lossPct: e.target.value })} />
            </Field>
            <Field label={t('Thứ tự')}>
              <Input inputMode="numeric" value={edit.sort} onChange={(e) => setEdit({ ...edit, sort: e.target.value.replace(/\D/g, '') })} />
            </Field>
            {edit.id && (
              <div className="flex items-end">
                <Checkbox checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} label={t('Đang dùng')} />
              </div>
            )}
          </div>
        </Modal>
      )}
    </Card>
  );
}

/** Màn hình bảng giá cỡ lớn để quay ra cho khách xem. */
function PriceScreen({ rows, onClose }: { rows: any[]; onClose: () => void }) {
  const store = useApp((s) => s.me?.store.name);
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 p-6 text-white" onClick={onClose}>
      <div className="mb-4 flex items-baseline justify-between">
        <div className="text-3xl font-bold text-amber-300">{store}</div>
        <div className="text-lg text-slate-300">{t('BẢNG GIÁ VÀNG')} · {dt(Date.now())}</div>
      </div>
      <table className="w-full flex-1 text-left">
        <thead>
          <tr className="text-xl text-slate-400">
            <th className="py-2">{t('Loại vàng')}</th>
            <th className="py-2 text-right">{t('Mua vào / chỉ')}</th>
            <th className="py-2 text-right">{t('Bán ra / chỉ')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.goldType.id} className="border-t border-slate-800 text-4xl">
              <td className="py-3 font-semibold text-amber-200">{r.goldType.code}</td>
              <td className="py-3 text-right tabular">{money(r.current?.buyPerChiMinor)}</td>
              <td className="py-3 text-right font-bold tabular text-amber-300">{money(r.current?.sellPerChiMinor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 text-sm text-slate-500">{t('Bấm vào màn hình để đóng')}</div>
    </div>
  );
}
