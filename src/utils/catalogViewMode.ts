export type CatalogViewMode = 'list' | 'cards';

export const CATALOG_VIEW_MODE_STORAGE_KEY = 'catalog_products_view_mode';
export const CARDS_PAGE_SIZE = 12;

export function parseCatalogViewMode(value: string | null | undefined): CatalogViewMode {
  return value === 'cards' ? 'cards' : 'list';
}

export function mergeProductPages<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  if (existing.length === 0) return [...incoming];
  if (incoming.length === 0) return [...existing];

  const incomingById = new Map(incoming.map((item) => [item.id, item]));
  const merged = existing.map((item) => incomingById.get(item.id) ?? item);
  const existingIds = new Set(existing.map((item) => item.id));

  for (const item of incoming) {
    if (!existingIds.has(item.id)) {
      merged.push(item);
      existingIds.add(item.id);
    }
  }

  return merged;
}

export function hasMoreProducts(loadedCount: number, totalElements: number): boolean {
  return loadedCount > 0 && loadedCount < totalElements;
}

export function computeLoadedCardsPages(loadedCount: number, pageSize = CARDS_PAGE_SIZE): number {
  if (pageSize <= 0) return 1;
  return Math.max(1, Math.ceil(Math.max(0, loadedCount) / pageSize));
}
