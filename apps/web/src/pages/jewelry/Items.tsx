// SPDX-License-Identifier: GPL-3.0-or-later
// Kho trang sức: mỗi món một mã (tem mã vạch), tuổi vàng, trọng lượng tổng / đá / vàng, tiền công, tiền đá.
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, LogOut, Plus, Printer, Tag } from 'lucide-react';
import { api, download, errMsg } from '../../lib/api.ts';
import { toast, useApp } from '../../lib/store.ts';
import { t } from '../../lib/i18n.ts';
import { dt, money } from '../../lib/format.ts';
import { printUrl } from '../../lib/print.ts';
import { Badge, Button, Field, Input, Modal, MoneyInput, PageHeader, Pager, Select, Table, Textarea } from '../../components/ui.tsx';
import { KIND_LABEL, REF_LABEL, STATUS_LABEL, W, WeightInput } from '../../components/Weight.tsx';

const LIMIT = 50;

export default function JewelryItems() {
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('in_stock');
  const [gold, setGold] = useState('');
  const [kind, setKind] = useState('');
  const [offset, setOffset] = useState(0);
  const [edit, setEdit] = useState<any | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const types = useQuery({ queryKey: ['gold-types'], queryFn: () => api.get<any[]>('/jewelry/gold-types') });
  const cats = useQuery({ queryKey: ['jw-cats'], queryFn: () => api.get<string[]>('/jewelry/items/categories') });
  const qs = `q=${encodeURIComponent(q)}&status=${status}&goldTypeId=${gold}&kind=${kind}`;
  const list = useQuery({ queryKey: ['jw-items', qs, offset], queryFn: () => api.get<any>(`/jewelry/items?${qs}&limit=${LIMIT}&offset=${offset}`) });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['jw-items'] });
    void qc.invalidateQueries({ queryKey: ['jw-item'] });
    void qc.invalidateQueries({ queryKey: ['jw-cats'] });
  };
  const toggle = (id: string) => {
    const s = new Set(picked);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    setPicked(s);
  };
  const printTags = (ids: string[]) => void printUrl(`/print/jw-tags?ids=${ids.join(',')}`);

  return (
    <div>
      <PageHeader
        title={t('Kho trang sức')}
        actions={
          <>
            {picked.size > 0 && can('labels.print') && (
              <Button variant="secondary" onClick={() => printTags([...picked])}>
                <Tag size={16} /> {t('In tem ({n})', { n: picked.size })}
              </Button>
            )}
            {can('reports.view') && (
              <Button variant="secondary" onClick={() => void download(`/jewelry/items?${qs}&format=xlsx`, 'mon-trang-suc.xlsx').catch((e) => toast(errMsg(e), 'error'))}>
                <Download size={16} /> Excel
              </Button>
            )}
            {can('jewelry.stock') && (
              <Button data-tour="items-add" onClick={() => setEdit({ kind: 'jewelry', goldTypeId: types.data?.[2]?.id ?? '', grossWeightLy: null, stoneWeightLy: 0, laborMinor: 0, stonePriceMinor: 0, costMinor: 0 })}>
                <Plus size={16} /> {t('Nhập món mới')}
              </Button>
            )}
          </>
        }
      />
      <div data-tour="items-filter" className="mb-3 flex flex-wrap gap-2">
        <Input className="w-64" placeholder={t('Tìm mã, tên món…')} value={q} onChange={(e) => (setQ(e.target.value), setOffset(0))} />
        <Select className="w-40" value={status} onChange={(e) => (setStatus(e.target.value), setOffset(0))}>
          <option value="all">{t('Mọi trạng thái')}</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {t(v)}
            </option>
          ))}
        </Select>
        <Select className="w-40" value={gold} onChange={(e) => (setGold(e.target.value), setOffset(0))}>
          <option value="">{t('Tất cả tuổi vàng')}</option>
          {types.data?.map((g) => (
            <option key={g.id} value={g.id}>
              {g.code}
            </option>
          ))}
        </Select>
        <Select className="w-48" value={kind} onChange={(e) => (setKind(e.target.value), setOffset(0))}>
          <option value="">{t('Mọi loại')}</option>
          {Object.entries(KIND_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {t(v)}
            </option>
          ))}
        </Select>
      </div>
      <div data-tour="items-list">
      <Table
        rows={list.data?.items ?? []}
        rowKey={(r: any) => r.id}
        onRow={(r: any) => setView(r.id)}
        columns={[
          {
            key: 'x',
            header: '',
            render: (r: any) => <input type="checkbox" checked={picked.has(r.id)} onClick={(e) => e.stopPropagation()} onChange={() => toggle(r.id)} />,
          },
          { key: 'c', header: t('Mã món'), render: (r: any) => <span className="font-mono text-xs">{r.code}</span> },
          { key: 'n', header: t('Tên món'), primary: true, render: (r: any) => r.name },
          { key: 'g', header: t('Tuổi vàng'), render: (r: any) => r.goldCode },
          { key: 'w', header: t('Tổng'), align: 'right', render: (r: any) => <W ly={r.grossWeightLy} /> },
          { key: 's', header: t('Đá'), align: 'right', render: (r: any) => (r.stoneWeightLy ? <W ly={r.stoneWeightLy} /> : '') },
          { key: 'v', header: t('Vàng'), align: 'right', render: (r: any) => <W ly={r.goldWeightLy} /> },
          { key: 'l', header: t('Tiền công'), align: 'right', render: (r: any) => money(r.laborMinor) },
          { key: 'p', header: t('Giá bán hiện tại'), align: 'right', render: (r: any) => <span className="font-semibold">{money(r.priceNowMinor)}</span> },
          { key: 'st', header: t('Trạng thái'), render: (r: any) => <Badge color={r.status === 'in_stock' ? 'green' : r.status === 'sold' ? 'blue' : 'slate'}>{t(STATUS_LABEL[r.status] ?? r.status)}</Badge> },
        ]}
      />
      </div>
      <Pager total={list.data?.total ?? 0} limit={LIMIT} offset={offset} onChange={setOffset} />
      {view && <ItemView id={view} onClose={() => setView(null)} onEdit={(it) => (setView(null), setEdit({ ...it }))} onPrint={(id) => printTags([id])} onChanged={refresh} />}
      {edit && <ItemEdit value={edit} types={types.data ?? []} cats={cats.data ?? []} onClose={() => setEdit(null)} onSaved={() => (setEdit(null), refresh())} />}
    </div>
  );
}

function ItemView({ id, onClose, onEdit, onPrint, onChanged }: { id: string; onClose: () => void; onEdit: (it: any) => void; onPrint: (id: string) => void; onChanged: () => void }) {
  const can = useApp((s) => s.can);
  const it = useQuery({ queryKey: ['jw-item', id], queryFn: () => api.get<any>(`/jewelry/items/${id}`) });
  const [out, setOut] = useState<string | null>(null);
  const d = it.data;
  const doOut = async () => {
    try {
      await api.post(`/jewelry/items/${id}/out`, { reason: out });
      toast(t('Đã xuất món khỏi kho'));
      setOut(null);
      onChanged();
      void it.refetch();
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };
  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title={d ? `${d.code} · ${d.name}` : t('Món')}
      footer={
        d && (
          <div className="flex flex-wrap gap-2">
            {can('labels.print') && (
              <Button variant="secondary" onClick={() => onPrint(d.id)}>
                <Printer size={16} /> {t('In tem')}
              </Button>
            )}
            {d.status === 'in_stock' && can('inventory.adjust') && (
              <Button variant="danger" onClick={() => setOut('')}>
                <LogOut size={16} /> {t('Xuất khỏi kho')}
              </Button>
            )}
            {d.status === 'in_stock' && can('jewelry.stock') && <Button onClick={() => onEdit(d)}>{t('Sửa')}</Button>}
          </div>
        )
      }
    >
      {d && (
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
            <Info k={t('Loại')} v={t(KIND_LABEL[d.kind] ?? d.kind)} />
            <Info k={t('Nhóm')} v={d.category ?? '—'} />
            <Info k={t('Tuổi vàng')} v={d.goldName} />
            <Info k={t('Trọng lượng tổng')} v={<W ly={d.grossWeightLy} detail />} />
            <Info k={t('Trọng lượng đá')} v={<W ly={d.stoneWeightLy} detail />} />
            <Info k={t('Trọng lượng vàng')} v={<W ly={d.goldWeightLy} detail />} />
            <Info k={t('Tiền công')} v={money(d.laborMinor)} />
            <Info k={t('Tiền đá')} v={money(d.stonePriceMinor)} />
            {can('reports.view') && <Info k={t('Giá vốn')} v={money(d.costMinor)} />}
            <Info k={t('Giá bán ra / chỉ')} v={money(d.sellPerChiMinor)} />
            <Info k={t('Giá bán hiện tại')} v={<b>{money(d.priceNowMinor)}</b>} />
            <Info k={t('Trạng thái')} v={t(STATUS_LABEL[d.status] ?? d.status)} />
            <Info k={t('Nhà cung cấp / người bán')} v={d.supplierName ?? '—'} />
            <Info k={t('Chứng từ / giấy kiểm định')} v={d.certificate ?? '—'} />
            <Info k={t('Ngày nhập')} v={dt(d.createdAt)} />
          </div>
          {d.note && <div className="rounded bg-slate-50 p-2">{d.note}</div>}
          {d.outReason && <div className="rounded bg-amber-50 p-2">{t('Lý do xuất: {r}', { r: d.outReason })}</div>}
          <div>
            <div className="mb-1 font-semibold">{t('Sổ vàng của món')}</div>
            <table className="w-full">
              <tbody>
                {d.history.map((h: any, i: number) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="py-1">{dt(h.at)}</td>
                    <td>{t(REF_LABEL[h.refType] ?? h.refType)}</td>
                    <td className={h.direction === 'in' ? 'text-emerald-700' : 'text-red-700'}>
                      {h.direction === 'in' ? '+' : '-'}
                      <W ly={h.weightLy} />
                    </td>
                    <td className="text-slate-500">{h.note ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {out !== null && (
        <Modal open size="sm" onClose={() => setOut(null)} title={t('Xuất món khỏi kho')} footer={<Button variant="danger" disabled={out.trim().length < 3} onClick={() => void doOut()}>{t('Xác nhận xuất')}</Button>}>
          <Field label={t('Lý do *')} hint={t('VD: gửi xưởng nấu lại, trả nhà cung cấp, chuyển chế tác')}>
            <Textarea autoFocus rows={2} value={out} onChange={(e) => setOut(e.target.value)} />
          </Field>
        </Modal>
      )}
    </Modal>
  );
}

const Info = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div>
    <div className="text-xs text-slate-500">{k}</div>
    <div>{v}</div>
  </div>
);

function ItemEdit({ value, types, cats, onClose, onSaved }: { value: any; types: any[]; cats: string[]; onClose: () => void; onSaved: () => void }) {
  const [e, setE] = useState<any>(value);
  const [busy, setBusy] = useState(false);
  const isNew = !e.id;
  const sensitive =
    !isNew &&
    (e.grossWeightLy !== value.grossWeightLy || e.stoneWeightLy !== value.stoneWeightLy || e.goldTypeId !== value.goldTypeId || e.laborMinor !== value.laborMinor || e.stonePriceMinor !== value.stonePriceMinor || e.costMinor !== value.costMinor);
  const gold = e.grossWeightLy !== null && e.grossWeightLy !== undefined ? e.grossWeightLy - (e.stoneWeightLy ?? 0) : null;
  const save = async () => {
    setBusy(true);
    try {
      const body = {
        code: e.code || null,
        name: e.name,
        category: e.category || null,
        kind: e.kind,
        goldTypeId: e.goldTypeId,
        grossWeightLy: e.grossWeightLy,
        stoneWeightLy: e.stoneWeightLy ?? 0,
        laborMinor: e.laborMinor ?? 0,
        stonePriceMinor: e.stonePriceMinor ?? 0,
        costMinor: e.costMinor ?? 0,
        supplierName: e.supplierName || null,
        certificate: e.certificate || null,
        note: e.note || null,
        reason: e.reason || null,
      };
      const r = isNew ? await api.post<any>('/jewelry/items', body) : await api.put<any>(`/jewelry/items/${e.id}`, body);
      toast(isNew ? t('Đã nhập món {code}', { code: r.code }) : t('Đã lưu món'));
      onSaved();
    } catch (err) {
      toast(errMsg(err), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title={isNew ? t('Nhập món mới') : t('Sửa món {code}', { code: e.code })}
      footer={
        <Button loading={busy} disabled={!e.name?.trim() || !e.goldTypeId || !e.grossWeightLy || (gold !== null && gold < 0) || (sensitive && !e.reason?.trim())} onClick={() => void save()}>
          {t('Lưu')}
        </Button>
      }
    >
      <div data-tour="item-form" className="grid gap-3 sm:grid-cols-3">
        <Field label={t('Mã món (tem)')} hint={isNew ? t('Bỏ trống để tự sinh') : undefined}>
          <Input value={e.code ?? ''} onChange={(x) => setE({ ...e, code: x.target.value.toUpperCase() })} />
        </Field>
        <Field label={t('Tên món *')} className="sm:col-span-2">
          <Input autoFocus value={e.name ?? ''} onChange={(x) => setE({ ...e, name: x.target.value })} />
        </Field>
        <Field label={t('Loại')}>
          <Select value={e.kind} onChange={(x) => setE({ ...e, kind: x.target.value })}>
            {Object.entries(KIND_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {t(v)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('Tuổi vàng *')}>
          <Select value={e.goldTypeId} onChange={(x) => setE({ ...e, goldTypeId: x.target.value })}>
            <option value="">—</option>
            {types
              .filter((g) => g.active)
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.code} · {g.name}
                </option>
              ))}
          </Select>
        </Field>
        <Field label={t('Nhóm')}>
          <Input list="jw-cats" value={e.category ?? ''} onChange={(x) => setE({ ...e, category: x.target.value })} placeholder={t('Nhẫn, dây chuyền…')} />
          <datalist id="jw-cats">
            {cats.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label={t('Trọng lượng tổng *')}>
          <WeightInput value={e.grossWeightLy ?? null} onChange={(v) => setE({ ...e, grossWeightLy: v })} />
        </Field>
        <Field label={t('Trọng lượng đá')}>
          <WeightInput allowZero value={e.stoneWeightLy ?? 0} onChange={(v) => setE({ ...e, stoneWeightLy: v ?? 0 })} />
        </Field>
        <Field label={t('Trọng lượng vàng')} error={gold !== null && gold < 0 ? t('Đá lớn hơn tổng') : null}>
          <div className="pt-2 font-semibold">
            <W ly={gold} detail />
          </div>
        </Field>
        <Field label={t('Tiền công')}>
          <MoneyInput value={e.laborMinor ?? 0} onChange={(v) => setE({ ...e, laborMinor: v ?? 0 })} />
        </Field>
        <Field label={t('Tiền đá')}>
          <MoneyInput value={e.stonePriceMinor ?? 0} onChange={(v) => setE({ ...e, stonePriceMinor: v ?? 0 })} />
        </Field>
        <Field label={t('Giá vốn')}>
          <MoneyInput value={e.costMinor ?? 0} onChange={(v) => setE({ ...e, costMinor: v ?? 0 })} />
        </Field>
        <Field label={t('Nhà cung cấp')}>
          <Input value={e.supplierName ?? ''} onChange={(x) => setE({ ...e, supplierName: x.target.value })} />
        </Field>
        <Field label={t('Chứng từ / giấy kiểm định')} className="sm:col-span-2">
          <Input value={e.certificate ?? ''} onChange={(x) => setE({ ...e, certificate: x.target.value })} placeholder={t('Số hóa đơn, số phiếu kiểm định…')} />
        </Field>
        <Field label={t('Ghi chú')} className="sm:col-span-3">
          <Textarea rows={2} value={e.note ?? ''} onChange={(x) => setE({ ...e, note: x.target.value })} />
        </Field>
        {sensitive && (
          <Field label={t('Lý do sửa *')} className="sm:col-span-3" hint={t('Sửa trọng lượng, tuổi vàng, tiền công hoặc giá vốn được ghi nhật ký.')}>
            <Input value={e.reason ?? ''} onChange={(x) => setE({ ...e, reason: x.target.value })} />
          </Field>
        )}
      </div>
    </Modal>
  );
}
