// SPDX-License-Identifier: GPL-3.0-or-later
// Kiểm kê vàng: quét từng món, cân lại trọng lượng; chốt thì món thiếu thành mất, lệch trọng lượng được ghi sổ vàng.
import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api, errMsg } from '../../lib/api.ts';
import { toast, useApp } from '../../lib/store.ts';
import { t } from '../../lib/i18n.ts';
import { dt } from '../../lib/format.ts';
import { confirmDialog } from '../../components/dialogs.tsx';
import { Alert, Badge, Button, Card, Field, Input, Modal, PageHeader, Stat, Table, Textarea } from '../../components/ui.tsx';
import { W, WeightInput } from '../../components/Weight.tsx';

const STATUS: Record<string, string> = { draft: 'Đang kiểm', confirmed: 'Đã chốt', cancelled: 'Đã hủy' };

export default function GoldCounts() {
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const list = useQuery({ queryKey: ['jw-counts'], queryFn: () => api.get<any[]>('/jewelry/counts') });
  const [open, setOpen] = useState<string | null>(null);
  const create = async () => {
    try {
      const c = await api.post<any>('/jewelry/counts', {});
      void qc.invalidateQueries({ queryKey: ['jw-counts'] });
      setOpen(c.id);
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };
  return (
    <div>
      <PageHeader
        title={t('Kiểm kê vàng')}
        actions={
          can('inventory.count') && (
            <Button data-tour="counts-new" onClick={() => void create()}>
              <Plus size={16} /> {t('Tạo phiếu kiểm kê')}
            </Button>
          )
        }
      />
      <Table
        rows={list.data ?? []}
        rowKey={(r) => r.id}
        onRow={(r) => setOpen(r.id)}
        columns={[
          { key: 'n', header: t('Số phiếu'), primary: true, render: (r) => <span className="font-mono text-xs">{r.docNo}</span> },
          { key: 't', header: t('Tạo lúc'), render: (r) => dt(r.createdAt) },
          { key: 'u', header: t('Người tạo'), render: (r) => r.userName },
          { key: 'p', header: t('Đã quét'), align: 'right', render: (r) => `${r.found} / ${r.total}` },
          { key: 's', header: t('Trạng thái'), render: (r) => <Badge color={r.status === 'draft' ? 'amber' : r.status === 'confirmed' ? 'green' : 'slate'}>{t(STATUS[r.status] ?? r.status)}</Badge> },
        ]}
      />
      {open && <CountView id={open} onClose={() => (setOpen(null), void qc.invalidateQueries({ queryKey: ['jw-counts'] }))} />}
    </div>
  );
}

function CountView({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const c = useQuery({ queryKey: ['jw-count', id], queryFn: () => api.get<any>(`/jewelry/counts/${id}`) });
  const [code, setCode] = useState('');
  const [weight, setWeight] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const codeRef = useRef<HTMLInputElement>(null);
  const d = c.data;
  const draft = d?.status === 'draft';
  const scan = async () => {
    if (!code.trim()) return;
    try {
      const r = await api.post<any>(`/jewelry/counts/${id}/scan`, { code: code.trim(), countedWeightLy: weight });
      qc.setQueryData(['jw-count', id], r);
      setCode('');
      setWeight(null);
    } catch (e) {
      toast(errMsg(e), 'error');
    }
    codeRef.current?.focus();
  };
  const confirm = async () => {
    if (!(await confirmDialog(t('Chốt kiểm kê'), t('Món chưa quét sẽ ghi là mất, trọng lượng cân lại sẽ cập nhật vào sổ vàng. Tiếp tục?'), t('Chốt'), true))) return;
    try {
      const r = await api.post<any>(`/jewelry/counts/${id}/confirm`, { note: note || null });
      qc.setQueryData(['jw-count', id], r);
      toast(t('Đã chốt kiểm kê'));
      void qc.invalidateQueries({ queryKey: ['jw-items'] });
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };
  const cancel = async () => {
    if (!(await confirmDialog(t('Hủy phiếu kiểm kê'), t('Phiếu sẽ bị hủy, không thay đổi kho.'), t('Hủy phiếu'), true))) return;
    try {
      const r = await api.post<any>(`/jewelry/counts/${id}/cancel`);
      qc.setQueryData(['jw-count', id], r);
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };
  return (
    <Modal
      open
      size="xl"
      onClose={onClose}
      title={d ? `${d.docNo} · ${t(STATUS[d.status] ?? d.status)}` : t('Kiểm kê')}
      footer={
        draft && (
          <div className="flex gap-2">
            {can('inventory.count') && (
              <Button variant="ghost" onClick={() => void cancel()}>
                {t('Hủy phiếu')}
              </Button>
            )}
            {can('inventory.adjust') && <Button onClick={() => void confirm()}>{t('Chốt kiểm kê')}</Button>}
          </div>
        )
      }
    >
      {d && (
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label={t('Tổng món')} value={d.total} />
            <Stat label={t('Đã quét')} value={d.foundCount} />
            <Stat label={t('Chưa thấy')} value={d.missingCount} tone={d.missingCount ? 'red' : undefined} />
            <Stat label={t('Lệch trọng lượng')} value={<W ly={d.weightDiffLy} />} tone={d.weightDiffLy ? 'red' : undefined} />
          </div>
          {draft && can('inventory.count') && (
            <Card>
              <div className="flex flex-wrap items-end gap-2">
                <Field label={t('Mã tem')}>
                  <Input
                    ref={codeRef}
                    autoFocus
                    className="w-56"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void scan();
                    }}
                  />
                </Field>
                <Field label={t('Cân lại (bỏ trống = đúng sổ)')}>
                  <WeightInput className="w-48" value={weight} onChange={setWeight} onEnter={() => void scan()} />
                </Field>
                <Button onClick={() => void scan()}>{t('Ghi nhận')}</Button>
              </div>
            </Card>
          )}
          {draft && (d.missingCount > 0 || d.weightDiffLy !== 0) && (
            <Field label={t('Ghi chú chênh lệch *')}>
              <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          )}
          {!draft && d.note && <Alert kind="info">{d.note}</Alert>}
          <Table
            rows={d.lines}
            rowKey={(l: any) => l.itemId}
            columns={[
              { key: 'c', header: t('Mã'), render: (l: any) => <span className="font-mono text-xs">{l.code}</span> },
              { key: 'n', header: t('Món'), primary: true, render: (l: any) => l.name },
              { key: 'g', header: t('Tuổi'), render: (l: any) => l.goldCode },
              { key: 'e', header: t('Theo sổ'), align: 'right', render: (l: any) => <W ly={l.expectedWeightLy} /> },
              { key: 'w', header: t('Cân lại'), align: 'right', render: (l: any) => (l.found ? <W ly={l.countedWeightLy} /> : '') },
              { key: 'd', header: t('Lệch'), align: 'right', render: (l: any) => (l.diffLy ? <span className="text-red-700"><W ly={l.diffLy} /></span> : '') },
              {
                key: 's',
                header: '',
                render: (l: any) =>
                  l.found ? <Badge color="green">{t('Đã thấy')}</Badge> : l.itemStatus !== 'in_stock' ? <Badge>{t('Đã bán / xuất')}</Badge> : <Badge color="red">{t('Chưa thấy')}</Badge>,
              },
            ]}
          />
        </div>
      )}
    </Modal>
  );
}
