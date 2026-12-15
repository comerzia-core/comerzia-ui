import { useState, useEffect, useMemo } from 'react';
import { ComerziaModal } from '../../../components/ui/ComerziaModal';
import { ComerziaInput } from '../../../components/ui/ComerziaInput';
import { BtnCancel, BtnSave } from '../../../components/ui/CrudButtons';
import { commercialService } from '../services/commercialService';
import type { SalePriceResponse } from '../types/commercial';
import { useToast } from '../../../context/ToastContext';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  variantId: string;
  variantName: string;
  activePrices?: SalePriceResponse[];
  initialPriceTypeId?: string;
  onSuccess: () => void;
}

export const ChangePriceModal = ({ isOpen, onClose, variantId, variantName, activePrices = [], initialPriceTypeId = '', onSuccess }: Props) => {
  const [priceTypeId, setPriceTypeId] = useState(initialPriceTypeId);
  const [salePrice, setSalePrice] = useState<number | ''>('');
  const [discountPrice, setDiscountPrice] = useState<number | ''>('');

  const [shakeKey, setShakeKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { error: toastError, success: toastSuccess } = useToast();

  useEffect(() => {
    if (isOpen) {
      setPriceTypeId(initialPriceTypeId);
      const currentPrice = activePrices.find(p => p.priceTypeId === initialPriceTypeId);
      setSalePrice(currentPrice?.salePrice || '');
      setDiscountPrice(currentPrice?.discountPrice && currentPrice.discountPrice > 0 ? currentPrice.discountPrice : '');
    }
  }, [isOpen, initialPriceTypeId, activePrices]);

  const handleSubmit = async () => {
    if (!priceTypeId || salePrice === '') {
      setShakeKey(prev => prev + 1);
      return;
    }
    const numericSale = Number(salePrice);
    const rawDiscount = discountPrice !== '' ? Number(discountPrice) : null;
    if (rawDiscount != null && (isNaN(rawDiscount) || rawDiscount < 0)) {
      toastError("El precio de descuento debe ser un valor positivo.");
      return;
    }
    if (rawDiscount != null && rawDiscount > 0 && rawDiscount >= numericSale) {
      toastError("El precio de descuento debe ser menor al precio de venta.");
      return;
    }
    const normalizedDiscount = rawDiscount != null && rawDiscount > 0 ? rawDiscount : null;

    setIsSubmitting(true);
    try {
      await commercialService.changePrice({
        variantId,
        priceTypeId,
        salePrice: numericSale,
        discountPrice: normalizedDiscount
      });
      toastSuccess("Precio actualizado exitosamente. SCD Type 2 generado.");
      onSuccess();
      onClose();
    } catch (e: any) {
      toastError(e.response?.data?.message || "Error al actualizar el precio.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentPrice = useMemo(() => {
    if (!priceTypeId || !activePrices.length) return null;
    return activePrices.find(p => p.priceTypeId === priceTypeId)?.salePrice || null;
  }, [priceTypeId, activePrices]);

  const variationData = useMemo(() => {
    if (currentPrice == null || salePrice === '' || Number(salePrice) === 0) return null;
    const newPrice = Number(salePrice);
    if (newPrice === currentPrice) return null;
    
    const diff = newPrice - currentPrice;
    const percentage = (diff / currentPrice) * 100;
    
    return {
      isUp: diff > 0,
      percentage: Math.abs(percentage).toFixed(2),
      diff: Math.abs(diff).toFixed(2)
    };
  }, [currentPrice, salePrice]);

  return (
    <ComerziaModal
      isOpen={isOpen}
      onClose={onClose}
      title="Actualizar Precio"
      size="md"
    >
      <div className="space-y-4">
        <div className="bg-info/10 text-info p-3 rounded-lg text-sm mb-4">
          Actualizando precio para: <strong>{variantName}</strong>.<br/>
          Tipo de precio: <strong>{activePrices.find(p => p.priceTypeId === priceTypeId)?.priceTypeName || 'Desconocido'}</strong>.<br/>
          El sistema cerrará el precio anterior y activará este nuevo (SCD Type 2).
        </div>
        {currentPrice != null && (
          <div className="text-sm text-base-content/60 font-mono">
            Precio actual vigente: <strong>{currentPrice.toFixed(2)}</strong>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <ComerziaInput
            label="Precio con Descuento"
            type="number"
            value={discountPrice}
            onChange={(e) => setDiscountPrice(e.target.value ? Number(e.target.value) : '')}
          />
          <div>
            <ComerziaInput
              label="Precio de Venta"
              type="number"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value ? Number(e.target.value) : '')}
              error={salePrice === '' && shakeKey > 0 ? "Requerido" : ""}
              shakeKey={shakeKey}
              isRequired
            />
            {variationData && (
              <div className={`text-xs mt-1 flex items-center gap-1 ${variationData.isUp ? 'text-success' : 'text-error'}`}>
                {variationData.isUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                Estás {variationData.isUp ? 'subiendo' : 'bajando'} el precio un {variationData.percentage}%
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-row items-center gap-2 mt-6 pt-3 border-t border-base-200 w-full sm:justify-end">
          <BtnCancel onClick={onClose} disabled={isSubmitting} responsive={true} className="flex-1 sm:flex-none sm:w-auto min-w-0" />
          <BtnSave onClick={handleSubmit} isLoading={isSubmitting} responsive={true} className="flex-1 sm:flex-none sm:w-auto min-w-0" />
        </div>
      </div>
    </ComerziaModal>
  );
};
