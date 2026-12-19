// SPDX-License-Identifier: GPL-3.0-or-later
// Dữ kiện cho checklist người mới, đọc từ API có sẵn (chỉ GET, không sửa server).
// Mỗi dữ kiện đọc riêng: lỗi/thiếu quyền => undefined (coi như chưa biết, việc đó chưa đánh dấu).
import { apiGet } from './adapter.ts';
import type { Facts, Viewer } from './types.ts';

async function safe<T>(fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch {
    return undefined;
  }
}

export async function loadFacts(v: Viewer): Promise<Facts> {
  const has = (p: string) => v.permissions.includes(p);
  const [settings, board, items, txns] = await Promise.all([
    safe(() => apiGet<{ phone?: string | null; address?: string | null }>('/settings')),
    safe(() => apiGet<{ current?: unknown | null }[]>('/jewelry/prices')),
    has('products.read') ? safe(() => apiGet<{ total: number }>('/jewelry/items?status=all&limit=1')) : undefined,
    safe(() => apiGet<unknown[]>('/jewelry/txns?from=2000-01-01&to=2099-12-31&status=completed')),
  ]);
  return {
    storeInfo: settings ? !!(settings.phone?.trim() || settings.address?.trim()) : undefined,
    hasPrice: Array.isArray(board) ? board.some((b) => !!b.current) : undefined,
    hasItem: items ? items.total > 0 : undefined,
    hasTxn: Array.isArray(txns) ? txns.length > 0 : undefined,
  };
}
