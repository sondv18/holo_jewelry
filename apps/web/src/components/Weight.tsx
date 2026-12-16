// SPDX-License-Identifier: GPL-3.0-or-later
// Ô nhập và hiển thị trọng lượng vàng. Giá trị luôn là số nguyên LY; người dùng nhập theo chỉ (vd. 1,25) hoặc gram.
import { useEffect, useRef, useState } from 'react';
import { formatChi, formatWeightParts, lyToGramText, parseChi, parseGram } from '@jewelry/shared';
import { t } from '../lib/i18n.ts';
import { Input, cx } from './ui.tsx';

export function WeightInput({
  value,
  onChange,
  className,
  autoFocus,
  allowZero,
  onEnter,
}: {
  value: number | null;
  onChange: (ly: number | null) => void;
  className?: string;
  autoFocus?: boolean;
  allowZero?: boolean;
  onEnter?: () => void;
}) {
  const [unit, setUnit] = useState<'chi' | 'g'>('chi');
  const [text, setText] = useState(value === null ? '' : formatChi(value));
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) {
      setText(value === null ? '' : unit === 'chi' ? formatChi(value) : lyToGramText(value));
      last.current = value;
    }
  }, [value, unit]);
  const parse = (s: string, u: 'chi' | 'g') => (s.trim() === '' ? null : u === 'chi' ? parseChi(s) : parseGram(s));
  const bad = text.trim() !== '' && parse(text, unit) === null;
  return (
    <div className={cx('flex flex-col', className)}>
      <div className="flex gap-1">
        <Input
          inputMode="decimal"
          autoFocus={autoFocus}
          className={cx('min-w-0 flex-1 text-right tabular', bad && 'border-red-400')}
          value={text}
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onEnter) onEnter();
          }}
          onChange={(e) => {
            setText(e.target.value);
            const v = parse(e.target.value, unit);
            const ok = v === null ? null : v === 0 && !allowZero ? null : v;
            last.current = ok;
            onChange(ok);
          }}
        />
        <button
          type="button"
          className="w-14 shrink-0 rounded-md border border-slate-300 bg-white text-xs text-slate-600 hover:bg-slate-50"
          title={t('Đổi đơn vị nhập')}
          onClick={() => {
            const nu = unit === 'chi' ? 'g' : 'chi';
            setUnit(nu);
            setText(value === null ? '' : nu === 'chi' ? formatChi(value) : lyToGramText(value));
          }}
        >
          {unit === 'chi' ? t('chỉ') : 'gram'}
        </button>
      </div>
      <span className="mt-0.5 text-xs text-slate-500">{value !== null ? `${formatWeightParts(value)} · ${lyToGramText(value)} g` : ' '}</span>
    </div>
  );
}

/** Hiển thị trọng lượng: "1,25 chỉ" kèm dạng chỉ-phân-ly nhỏ bên dưới khi cần. */
export function W({ ly, detail }: { ly: number | null | undefined; detail?: boolean }) {
  if (ly === null || ly === undefined) return <span>—</span>;
  return (
    <span className="tabular" title={`${formatWeightParts(ly)} · ${lyToGramText(ly)} g`}>
      {formatChi(ly)} {t('chỉ')}
      {detail && <span className="block text-xs text-slate-500">{formatWeightParts(ly)}</span>}
    </span>
  );
}

export const KIND_LABEL: Record<string, string> = { jewelry: 'Trang sức', bar: 'Vàng miếng / nhẫn trơn', old: 'Vàng cũ' };
export const STATUS_LABEL: Record<string, string> = { in_stock: 'Trong kho', sold: 'Đã bán', out: 'Đã xuất', lost: 'Mất / thiếu', voided: 'Đã hủy' };
export const TXN_KIND_LABEL: Record<string, string> = { sale: 'Bán', buyback: 'Mua lại', exchange: 'Đổi' };
export const REF_LABEL: Record<string, string> = {
  stock_in: 'Nhập món',
  stock_out: 'Xuất món',
  adjust: 'Điều chỉnh',
  sale: 'Bán',
  buyback: 'Mua lại',
  void: 'Hủy giao dịch',
  count: 'Kiểm kê',
};
