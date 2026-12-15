import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Tag } from 'lucide-react';
import { commercialService } from '../services/commercialService';
import type { SalePriceResponse } from '../types/commercial';
import { useAuthStore } from '../../../stores/useAuthStore';
import { normalizeReferenceSalePrices } from '../../../utils/variantSalePriceReference';

interface Props {
  variantId?: string | null;
  currencyCode?: string;
}

export const VariantSalePricesReference = ({ variantId, currencyCode }: Props) => {
  const { hasPermission, userProfile } = useAuthStore();
  const canReadPrices = hasPermission('COM_PRICES_READ');
  const currency = currencyCode || userProfile?.companySettings?.currencyCode || 'BOB';

  const [isOpen, setIsOpen] = useState(false);
  const [prices, setPrices] = useState<SalePriceResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setIsOpen(false);
    setHasError(false);

    if (!canReadPrices || !variantId) {
      setPrices([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    commercialService
      .getActiveSalePricesByVariant(variantId)
      .then((res) => {
        if (!cancelled) {
          setPrices(Array.isArray(res) ? res : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Error loading variant active sale prices:', err);
          setPrices([]);
          setHasError(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [variantId, canReadPrices]);

  const formattedPrices = useMemo(() => normalizeReferenceSalePrices(prices), [prices]);

  if (!canReadPrices || !variantId) {
    return null;
  }

  const formatMoney = (value: number) =>
    value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="rounded-xl border border-base-300/70 bg-base-200/40 overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-base-200/80 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <Tag size={14} className="text-primary shrink-0" />
          <span className="text-xs font-semibold text-base-content truncate">
            Precios de venta
          </span>
          {isLoading ? (
            <span className="loading loading-spinner loading-xs text-primary/70" />
          ) : (
            <span className="badge badge-xs badge-ghost font-mono text-[10px]">
              {formattedPrices.length}
            </span>
          )}
        </span>

        <span className="flex items-center gap-1 text-[11px] font-semibold text-primary shrink-0">
          <span>{isOpen ? 'Ocultar' : 'Ver'}</span>
          {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </span>
      </button>

      {isOpen && (
        <div className="px-3 pb-2.5 pt-2 border-t border-base-300/60 bg-base-100/80">
          {isLoading ? (
            <div className="py-2 flex items-center justify-center gap-2 text-xs text-base-content/50">
              <span className="loading loading-spinner loading-xs text-primary" />
              <span>Cargando precios...</span>
            </div>
          ) : hasError ? (
            <p className="text-xs text-error/80 py-1">
              No se pudieron consultar los precios de venta.
            </p>
          ) : formattedPrices.length === 0 ? (
            <p className="text-xs text-base-content/50 italic py-1">
              Esta variante aún no tiene precios de venta configurados.
            </p>
          ) : (
            <ul className="divide-y divide-base-200/80">
              {formattedPrices.map((item) => (
                <li key={item.id} className="py-2 first:pt-0.5 last:pb-0.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-base-content block truncate">
                      {item.priceTypeName}
                    </span>
                    {item.factor > 1 && (
                      <span className="text-[10px] font-mono text-base-content/50">
                        ×{item.factor} uds
                      </span>
                    )}
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <div className="text-xs font-bold font-mono text-base-content">
                      {currency} {formatMoney(item.unitSalePrice)}
                      {item.factor > 1 && (
                        <span className="text-[10px] font-normal text-base-content/50"> /u</span>
                      )}
                    </div>

                    {item.factor > 1 && (
                      <div className="text-[10px] font-mono text-base-content/55">
                        Total: {currency} {formatMoney(item.totalSalePrice)}
                      </div>
                    )}

                    {item.hasDiscount && item.unitDiscountPrice != null && (
                      <div className="text-[11px] font-semibold font-mono text-secondary">
                        Desc.: {currency} {formatMoney(item.unitDiscountPrice)}
                        {item.factor > 1 && item.totalDiscountPrice != null && (
                          <span className="text-[10px] font-normal text-base-content/55">
                            {' '}(Tot: {formatMoney(item.totalDiscountPrice)})
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
