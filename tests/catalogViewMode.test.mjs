import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARDS_PAGE_SIZE,
  CATALOG_VIEW_MODE_STORAGE_KEY,
  computeLoadedCardsPages,
  hasMoreProducts,
  mergeProductPages,
  parseCatalogViewMode
} from '../src/utils/catalogViewMode.ts';

test('parseCatalogViewMode defaults to list for unknown or empty values and restores cards', () => {
  assert.equal(CATALOG_VIEW_MODE_STORAGE_KEY, 'catalog_products_view_mode');
  assert.equal(CARDS_PAGE_SIZE, 12);
  assert.equal(parseCatalogViewMode(null), 'list');
  assert.equal(parseCatalogViewMode(undefined), 'list');
  assert.equal(parseCatalogViewMode(''), 'list');
  assert.equal(parseCatalogViewMode('grid'), 'list');
  assert.equal(parseCatalogViewMode('list'), 'list');
  assert.equal(parseCatalogViewMode('cards'), 'cards');
});

test('mergeProductPages appends new products preserving order and updates existing ones without duplicates', () => {
  const page1 = [
    { id: 'p1', name: 'Camisa', imageUrl: 'https://cdn.example.com/1.jpg' },
    { id: 'p2', name: 'Pantalón', imageUrl: null }
  ];
  const page2 = [
    { id: 'p2', name: 'Pantalón Actualizado', imageUrl: 'https://cdn.example.com/2.jpg' },
    { id: 'p3', name: 'Zapatos', imageUrl: 'https://cdn.example.com/3.jpg' }
  ];

  const merged = mergeProductPages(page1, page2);

  assert.equal(merged.length, 3);
  assert.deepEqual(
    merged.map((p) => ({ id: p.id, name: p.name })),
    [
      { id: 'p1', name: 'Camisa' },
      { id: 'p2', name: 'Pantalón Actualizado' },
      { id: 'p3', name: 'Zapatos' }
    ]
  );
  assert.equal(merged[1].imageUrl, 'https://cdn.example.com/2.jpg');
});

test('hasMoreProducts only enables Load More when items are loaded and total exceeds loaded count', () => {
  assert.equal(hasMoreProducts(0, 0), false);
  assert.equal(hasMoreProducts(0, 25), false);
  assert.equal(hasMoreProducts(12, 25), true);
  assert.equal(hasMoreProducts(24, 25), true);
  assert.equal(hasMoreProducts(25, 25), false);
  assert.equal(hasMoreProducts(30, 25), false);
});

test('computeLoadedCardsPages preserves loaded chunks cleanly on refresh after edits or deletes', () => {
  assert.equal(computeLoadedCardsPages(0), 1);
  assert.equal(computeLoadedCardsPages(12), 1);
  assert.equal(computeLoadedCardsPages(13), 2);
  assert.equal(computeLoadedCardsPages(23), 2);
  assert.equal(computeLoadedCardsPages(24), 2);
  assert.equal(computeLoadedCardsPages(25), 3);
});
