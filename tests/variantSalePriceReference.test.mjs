import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeReferenceSalePrices } from '../src/utils/variantSalePriceReference.ts';

test('normalizeReferenceSalePrices sorts by factor, computes pack totals, and only marks strictly valid discounts', () => {
  const result = normalizeReferenceSalePrices([
    {
      priceTypeId: 'pt-box',
      priceTypeName: 'Caja',
      equivalenceFactor: 12,
      salePrice: 45,
      discountPrice: 40
    },
    {
      priceTypeId: 'pt-unit',
      priceTypeName: 'Unidad',
      equivalenceFactor: 1,
      salePrice: 50,
      discountPrice: 0
    },
    {
      priceTypeId: 'pt-half',
      priceTypeName: 'Media Docena',
      equivalenceFactor: 6,
      salePrice: 48,
      discountPrice: 48
    },
    {
      priceTypeId: 'pt-invalid',
      priceTypeName: 'Sin Precio',
      equivalenceFactor: 1,
      salePrice: 0,
      discountPrice: null
    }
  ]);

  assert.equal(result.length, 3);
  assert.deepEqual(
    result.map((item) => item.priceTypeName),
    ['Unidad', 'Media Docena', 'Caja']
  );

  // Unidad: discountPrice 0 must be treated as no discount
  assert.equal(result[0].hasDiscount, false);
  assert.equal(result[0].unitDiscountPrice, null);
  assert.equal(result[0].totalSalePrice, 50);

  // Media Docena: discountPrice === salePrice must be treated as no discount
  assert.equal(result[1].hasDiscount, false);
  assert.equal(result[1].totalSalePrice, 288);

  // Caja: valid discount < salePrice computes both unit and pack totals
  assert.equal(result[2].hasDiscount, true);
  assert.equal(result[2].unitSalePrice, 45);
  assert.equal(result[2].totalSalePrice, 540);
  assert.equal(result[2].unitDiscountPrice, 40);
  assert.equal(result[2].totalDiscountPrice, 480);
});
