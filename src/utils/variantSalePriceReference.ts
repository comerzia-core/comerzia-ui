import type { SalePriceResponse } from '../features/commercial/types/commercial';

export interface ReferenceSalePriceItem {
  id: string;
  priceTypeName: string;
  factor: number;
  unitSalePrice: number;
  totalSalePrice: number;
  hasDiscount: boolean;
  unitDiscountPrice: number | null;
  totalDiscountPrice: number | null;
}

export function normalizeReferenceSalePrices(prices: SalePriceResponse[]): ReferenceSalePriceItem[] {
  return (prices || [])
    .filter((price) => price.salePrice != null && Number.isFinite(Number(price.salePrice)) && Number(price.salePrice) > 0)
    .map((price, index) => {
      const unitSalePrice = Number(price.salePrice);
      const rawFactor = price.equivalenceFactor ?? price.priceType?.equivalenceFactor ?? 1;
      const factor = Number.isFinite(Number(rawFactor)) && Number(rawFactor) > 0 ? Number(rawFactor) : 1;
      const rawDiscount = price.discountPrice != null ? Number(price.discountPrice) : null;
      const hasDiscount = rawDiscount != null && Number.isFinite(rawDiscount) && rawDiscount > 0 && rawDiscount < unitSalePrice;
      const priceTypeName = price.priceTypeName || price.priceType?.name || 'Estándar';

      return {
        id: price.priceTypeId || price.priceType?.id || `${priceTypeName}-${index}`,
        priceTypeName,
        factor,
        unitSalePrice,
        totalSalePrice: Number((unitSalePrice * factor).toFixed(2)),
        hasDiscount,
        unitDiscountPrice: hasDiscount ? rawDiscount : null,
        totalDiscountPrice: hasDiscount && rawDiscount != null ? Number((rawDiscount * factor).toFixed(2)) : null
      };
    })
    .sort((a, b) => a.factor - b.factor || a.priceTypeName.localeCompare(b.priceTypeName));
}
