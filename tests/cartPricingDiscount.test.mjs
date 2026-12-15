import test from 'node:test';
import assert from 'node:assert/strict';
import { getMaximumLineDiscount, hasValidDiscountLimit } from '../src/features/sales/utils/cartPricing.ts';

function buildItem(salePrice, discountPrice, equivalenceFactor = 1) {
  return {
    productVariantId: 'v-1',
    priceTypeId: 'pt-1',
    productName: 'Producto Prueba',
    variantName: 'Única',
    sku: 'SKU-1',
    salePrice,
    discountPrice,
    equivalenceFactor,
    activePrices: []
  };
}

test('hasValidDiscountLimit and getMaximumLineDiscount disable discounts when discountPrice is null, undefined, zero, negative, or >= salePrice', () => {
  for (const discountPrice of [null, undefined, 0, -5, 100, 120]) {
    const item = buildItem(100, discountPrice);
    assert.equal(hasValidDiscountLimit(item), false, `Expected no discount for discountPrice=${discountPrice}`);
    assert.equal(getMaximumLineDiscount(item, 1), 0, `Expected max discount 0 for discountPrice=${discountPrice}`);
    assert.equal(getMaximumLineDiscount(item, 5), 0, `Expected max discount 0 for qty=5 and discountPrice=${discountPrice}`);
  }
});

test('hasValidDiscountLimit and getMaximumLineDiscount allow exact discount margin when 0 < discountPrice < salePrice', () => {
  const unitItem = buildItem(100, 80, 1);
  assert.equal(hasValidDiscountLimit(unitItem), true);
  assert.equal(getMaximumLineDiscount(unitItem, 1), 20);
  assert.equal(getMaximumLineDiscount(unitItem, 3), 60);

  const packItem = buildItem(35, 30, 3);
  assert.equal(hasValidDiscountLimit(packItem), true);
  assert.equal(getMaximumLineDiscount(packItem, 2), 30);
});
