import { useState } from 'react';
import { ComerziaModal } from '../../../components/ui/ComerziaModal';
import { ComerziaInput } from '../../../components/ui/ComerziaInput';
import { ComerziaRadioGroup } from '../../../components/ui/ComerziaRadioGroup';
import { BtnSave, BtnCancel } from '../../../components/ui/CrudButtons';
import { useToast } from '../../../context/ToastContext';
import { Coins, Banknote } from 'lucide-react';
import { commercialService } from '../services/commercialService';
import type { StockEntryResponse, PendingCostEntryResponse } from '../types/commercial';
import { formatDateForUser } from '../../../utils/date';
import { VariantSalePricesReference } from './VariantSalePricesReference';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  stockEntry: StockEntryResponse | PendingCostEntryResponse | null;
  variantId?: string | null;
}

export const ValuateStockModal = ({ isOpen, onClose, onSuccess, stockEntry, variantId }: Props) => {
  const [costInputType, setCostInputType] = useState<'unit' | 'total'>('unit');
  const [costInputValue, setCostInputValue] = useState<number | ''>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { error: toastError, success: toastSuccess } = useToast();

  if (!stockEntry) return null;

  const resolvedVariantId = variantId || ('variantId' in stockEntry ? stockEntry.variantId : null);
  const qty = stockEntry.quantityIn;
  const val = typeof costInputValue === 'number' ? costInputValue : 0;
  
  const visualUnitCost = costInputType === 'unit' ? val : (qty > 0 ? Number((val / qty).toFixed(4)) : 0);
  const visualTotalCost = costInputType === 'total' ? val : Number((qty * val).toFixed(4));

  const handleSubmit = async () => {
    if (costInputValue === '') {
      toastError('Ingresa un costo válido.');
      return;
    }

    setIsSubmitting(true);
    try {
      await commercialService.valuateStockEntry(stockEntry.id, {
        unitCost: visualUnitCost,
        totalCost: visualTotalCost
      });
      toastSuccess('Stock valorizado correctamente.');
      setCostInputValue('');
      onSuccess();
      onClose();
    } catch (e: any) {
      const errorCode = e.response?.data?.errorCode;
      if (errorCode === 'invalid_cost_calculation') {
        toastError('Incongruencia de costos: El total no corresponde al unitario por la cantidad.');
      } else if (errorCode === 'bad_request') {
        toastError('Esta entrada ya fue valorizada o no está pendiente de costo.');
      } else if (errorCode === 'not_found' || e.response?.status === 404) {
        toastError('El registro de stock que intentas valorizar no existe.');
      } else {
        toastError(e.response?.data?.message || 'Error al valorizar el stock.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ComerziaModal isOpen={isOpen} onClose={onClose} title="Valorizar Stock Pendiente">
      <div className="space-y-4">
        <div className="bg-base-200 p-4 rounded-xl text-sm text-base-content/80 mb-4 space-y-1">
          {'productName' in stockEntry && (stockEntry as PendingCostEntryResponse).productName && (
            <p className="text-xs text-base-content/70">
              Producto: <strong className="text-base-content font-bold">{(stockEntry as PendingCostEntryResponse).productName} {(stockEntry as PendingCostEntryResponse).variantName ? `- ${(stockEntry as PendingCostEntryResponse).variantName}` : ''}</strong>
            </p>
          )}
          {stockEntry.branchName && (
            <p className="text-xs text-base-content/70">
              Sucursal: <strong className="text-base-content font-semibold">{stockEntry.branchName}</strong>
            </p>
          )}
          <p className="text-xs text-base-content/70">
            Cantidad Ingresada: <strong className="text-base-content font-bold">{qty}</strong> uds
          </p>
          <p className="text-xs text-base-content/70">
            Fecha de Ingreso: <strong className="text-base-content">{formatDateForUser(stockEntry.entryDate)}</strong>
          </p>
        </div>

        <VariantSalePricesReference variantId={isOpen ? resolvedVariantId : null} />
        
        <ComerziaRadioGroup
          label="Ingresar por:"
          name="costInputTypeModal"
          value={costInputType}
          onChange={(val) => { setCostInputType(val as any); setCostInputValue(''); }}
          options={[
            { value: 'unit', label: 'Costo Unitario', icon: <Coins size={20} /> },
            { value: 'total', label: 'Costo Total', icon: <Banknote size={20} /> }
          ]}
        />

        <ComerziaInput
          label={costInputType === 'unit' ? 'Costo Unitario' : 'Costo Total'}
          type="number"
          value={costInputValue}
          onChange={(e) => setCostInputValue(e.target.value ? Number(e.target.value) : '')}
          isRequired
        />

        {costInputValue !== '' && (
          <div className="text-sm text-base-content/70 bg-primary/10 p-3 rounded-lg flex justify-between items-center border border-primary/20">
            <span>{costInputType === 'unit' ? 'Costo Total Calculado:' : 'Costo Unitario Calculado:'}</span>
            <span className="font-bold text-primary text-lg">
              {costInputType === 'unit' ? visualTotalCost.toFixed(2) : visualUnitCost.toFixed(2)}
            </span>
          </div>
        )}

        <div className="flex flex-row items-center gap-2 mt-6 pt-3 border-t border-base-200 w-full sm:justify-end">
          <BtnCancel onClick={onClose} disabled={isSubmitting} responsive={true} className="flex-1 sm:flex-none sm:w-auto min-w-0" />
          <BtnSave 
            label="Valorizar" 
            onClick={handleSubmit} 
            isLoading={isSubmitting} 
            responsive={true}
            className="flex-1 sm:flex-none sm:w-auto min-w-0"
          />
        </div>
      </div>
    </ComerziaModal>
  );
};
