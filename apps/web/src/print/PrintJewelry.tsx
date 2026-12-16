// SPDX-License-Identifier: GPL-3.0-or-later
// In tem món trang sức (mã vạch + tuổi vàng + trọng lượng + tiền công) và phiếu giao dịch vàng.
import { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useQueries, useQuery } from '@tanstack/react-query';
import { barcodeSvg, formatChi, formatWeightParts } from '@jewelry/shared';
import { api } from '../lib/api.ts';
import { autoPrint } from '../lib/print.ts';
import { dt, methodLabel, money } from '../lib/format.ts';
import { t } from '../lib/i18n.ts';
import { TXN_KIND_LABEL } from '../components/Weight.tsx';
import { Line, PrintShell } from './PrintShell.tsx';

/** Tem dán món: khổ nhỏ 50 x 25 mm, mỗi tem một trang. */
export function PrintJwTags() {
  const [params] = useSearchParams();
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean);
  const qs = useQueries({ queries: ids.map((id) => ({ queryKey: ['jw-item', id], queryFn: () => api.get<any>(`/jewelry/items/${id}`) })) });
  const ready = qs.length > 0 && qs.every((q) => q.data);
  useEffect(() => {
    if (ready) autoPrint();
  }, [ready]);
  if (!ready) return null;
  return (
    <div>
      <style>{`
        @page { size: 50mm 25mm; margin: 0; }
        html, body, #root { height: auto; background: #fff; }
        body { margin: 0; }
        .tag { width: 50mm; height: 25mm; box-sizing: border-box; padding: 1mm 2mm; font-family: Arial, sans-serif; font-size: 8px; color: #000; page-break-after: always; overflow: hidden; }
        .tag .bc { height: 9mm; } .tag .bc svg { width: 100%; height: 100%; }
        .tag .row { display: flex; justify-content: space-between; }
        .tag .b { font-weight: bold; }
        @media screen { body { background: #e2e8f0; } .tag { background: #fff; margin: 8px auto; box-shadow: 0 1px 4px rgba(0,0,0,.2); } }
      `}</style>
      {qs.map((q) => {
        const it = q.data!;
        return (
          <div className="tag" key={it.id}>
            <div className="row b">
              <span>{it.name}</span>
              <span>{it.goldCode}</span>
            </div>
            <div className="bc" dangerouslySetInnerHTML={{ __html: barcodeSvg(it.code, { height: 30 }) }} />
            <div className="row">
              <span>
                {t('TL')}: {formatChi(it.grossWeightLy)}
                {it.stoneWeightLy ? ` (${t('đá')} ${formatChi(it.stoneWeightLy)})` : ''} {t('chỉ')}
              </span>
              <span>
                {t('Công')}: {money(it.laborMinor)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Phiếu giao dịch vàng (bán / mua lại / đổi) trên máy in nhiệt. */
export function PrintJwTxn() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const s = useQuery({ queryKey: ['jw-txn', id], queryFn: () => api.get<any>(`/jewelry/txns/${id}`) });
  const d = s.data;
  const sells = d?.lines.filter((l: any) => l.side === 'sell') ?? [];
  const buys = d?.lines.filter((l: any) => l.side === 'buy') ?? [];
  return (
    <PrintShell ready={!!d}>
      {() =>
        d && (
          <>
            <div className="c big">
              {d.kind === 'sale' ? t('PHIẾU BÁN VÀNG') : d.kind === 'buyback' ? t('PHIẾU MUA LẠI VÀNG') : t('PHIẾU ĐỔI VÀNG')}
            </div>
            {params.get('reprint') === '1' && <div className="c b">({t('IN LẠI')})</div>}
            {d.status === 'voided' && <div className="c b">*** {t('ĐÃ HỦY')} ***</div>}
            <div className="c">{t('Số: {no}', { no: d.docNo })}</div>
            <div className="c">{dt(d.createdAt)}</div>
            <div>{t('Thu ngân: {name}', { name: d.cashierName })}</div>
            {d.customerName && (
              <div>
                {t('Khách: {name}', { name: d.customerName })}
                {d.customerPhone ? ` - ${d.customerPhone}` : ''}
              </div>
            )}
            {sells.length > 0 && (
              <>
                <hr />
                <div className="b">{t('Hàng bán ra')}</div>
                {sells.map((l: any, i: number) => (
                  <div key={i} style={{ marginBottom: 3 }}>
                    <div className="b">
                      {l.itemCode} {l.name}
                    </div>
                    <Line l={`${l.goldTypeCode} · ${t('vàng')} ${formatChi(l.goldWeightLy)} ${t('chỉ')} × ${money(l.pricePerChiMinor)}`} r={money(l.goldAmountMinor)} />
                    {l.laborMinor > 0 && <Line l={t('Tiền công')} r={money(l.laborMinor)} />}
                    {l.stoneMinor > 0 && <Line l={t('Tiền đá')} r={money(l.stoneMinor)} />}
                    <Line l={t('Thành tiền')} r={money(l.lineTotalMinor)} b />
                  </div>
                ))}
              </>
            )}
            {buys.length > 0 && (
              <>
                <hr />
                <div className="b">{t('Vàng mua lại của khách')}</div>
                {buys.map((l: any, i: number) => (
                  <div key={i} style={{ marginBottom: 3 }}>
                    <div className="b">
                      {l.name} ({l.goldTypeCode})
                    </div>
                    <Line l={t('TL tổng / đá')} r={`${formatChi(l.grossWeightLy)} / ${formatChi(l.stoneWeightLy)} ${t('chỉ')}`} />
                    <Line l={t('Hao hụt {p}%', { p: String(l.lossBp / 100).replace('.', ',') })} r={`-${formatChi(l.lossWeightLy)} ${t('chỉ')}`} />
                    <Line l={`${t('Tính tiền')} ${formatWeightParts(l.netWeightLy)} × ${money(l.pricePerChiMinor)}`} r={money(l.lineTotalMinor)} b />
                    {l.appraisalNote && <div>{t('Kiểm định: {n}', { n: l.appraisalNote })}</div>}
                  </div>
                ))}
              </>
            )}
            <hr />
            {d.sellTotalMinor > 0 && <Line l={t('Tổng bán')} r={money(d.sellTotalMinor)} />}
            {d.discountMinor > 0 && <Line l={t('Giảm giá')} r={`-${money(d.discountMinor)}`} />}
            {d.buyTotalMinor > 0 && <Line l={t('Trừ vàng mua lại')} r={`-${money(d.buyTotalMinor)}`} />}
            <div className="big">
              <Line l={d.netMinor >= 0 ? t('KHÁCH TRẢ') : t('TIỆM TRẢ KHÁCH')} r={money(Math.abs(d.netMinor))} />
            </div>
            {d.payments
              .filter((p: any) => p.kind === 'payment')
              .map((p: any, i: number) => (
                <Line key={i} l={methodLabel(p.method)} r={money(p.amountMinor)} />
              ))}
            <hr />
            <div className="c">{t('Giá vàng chốt tại thời điểm giao dịch. Quý khách vui lòng giữ phiếu.')}</div>
            <div className="c">{t(TXN_KIND_LABEL[d.kind] ?? d.kind)}</div>
          </>
        )
      }
    </PrintShell>
  );
}
