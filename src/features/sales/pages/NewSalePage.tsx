import { InactiveProductNotice } from '../../commercial/components/InactiveProductNotice';
import { ProductVariantImage } from '../../commercial/components/ProductVariantImage';
import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../stores/useAuthStore';
import { salesService } from '../services/salesService';
import { posService } from '../../pos/services/posService';
import { hardwareService } from '../../pos/services/hardwareService';
import { HwPrintJobTypeCode } from '../../pos/types/hardware';
import type { ShiftSummaryResponse } from '../../pos/types/pos';
import { useRealtimeRefresh } from '../../realtime/hooks/useRealtimeRefresh';
import { useCartStore } from '../store/useCartStore';
import type {
  SalesCatalogItem,
  SalesProductResponse,
  SalesCatalogSuggestionResponse,
  SaleResponse,
  SaleBranchResponse,
  CreateSaleRequest,
  CustomerProfileResponse
} from '../types/sales';
import { useToast } from '../../../context/ToastContext';
import { CommercialProductSearchBar } from '../../commercial/components/CommercialProductSearchBar';
import { ComerziaButton } from '../../../components/ui/ComerziaButton';
import { ComerziaModal } from '../../../components/ui/ComerziaModal';
import { ComerziaSwitch } from '../../../components/ui/ComerziaSwitch';
import { BtnCancel, BtnPrint } from '../../../components/ui/CrudButtons';
import type { CartItem } from '../store/useCartStore';
import { ProductDiscountControl } from '../components/ProductDiscountControl';
import { PaySaleModal } from '../components/PaySaleModal';
import { RegisterSaleCustomerModal } from '../components/RegisterSaleCustomerModal';
import { getCartLineKey, getLineSubtotal, getMaximumLineDiscount, toCents } from '../utils/cartPricing';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  ShoppingCart,
  Store,
  ChevronDown,
  ChevronUp,
  Trash2,
  Tag,
  X,
  Monitor
} from 'lucide-react';
import { roundToTwo } from '../../../utils/currency';
import { formatTimeForUser } from '../../../utils/date';
import { getPosOperationMessage } from '../../pos/utils/posOperationMessages';
import { resolveBranchSelectorMode, resolveNewSaleCheckoutState } from '../../../utils/posDirectCheckout';

interface QuantityControlProps {
  item: CartItem;
  updateQuantity: (id: string, qty: number, priceTypeId?: string) => { success: boolean; message?: string };
  toastWarning: (msg: string) => void;
}

const QuantityControl = ({ item, updateQuantity, toastWarning }: QuantityControlProps) => {
  const factor = item.equivalenceFactor || 1;
  const isStockTracked = item.stockTracked !== false;
  const maxPackages = isStockTracked ? Math.floor((item.stock ?? 0) / factor) : undefined;
  const [val, setVal] = useState<string>(item.quantity.toString());

  useEffect(() => {
    setVal(item.quantity === 0 ? '' : item.quantity.toString());
  }, [item.quantity]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setVal(raw);
    const qty = parseInt(raw, 10);
    if (!isNaN(qty) && qty > 0) {
      const res = updateQuantity(item.productVariantId, qty, item.priceTypeId);
      if (!res.success && res.message && maxPackages !== undefined && qty > maxPackages) {
        toastWarning(res.message);
      }
    }
  };

  const handleCommit = () => {
    let qty = parseInt(val, 10);
    if (isNaN(qty) || qty <= 0) {
      setVal(item.quantity === 0 ? '' : item.quantity.toString());
      return;
    }

    const res = updateQuantity(item.productVariantId, qty, item.priceTypeId);
    const updatedItem = useCartStore.getState().items.find(i => i.productVariantId === item.productVariantId && i.priceTypeId === item.priceTypeId);
    if (updatedItem) {
      setVal(updatedItem.quantity.toString());
    }
    if (!res.success && res.message) {
      toastWarning(res.message);
    }
  };

  const totalUnits = item.quantity * factor;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="flex items-center justify-center gap-0.5 sm:gap-1">
        <button
          type="button"
          className="btn btn-circle btn-xs btn-ghost h-6 w-6 min-h-0 text-base-content/70 active:scale-95 transition-transform"
          onClick={() => {
            const res = updateQuantity(item.productVariantId, item.quantity - 1, item.priceTypeId);
            const updatedItem = useCartStore.getState().items.find(i => i.productVariantId === item.productVariantId && i.priceTypeId === item.priceTypeId);
            if (updatedItem) setVal(updatedItem.quantity.toString());
            if (!res.success && res.message) toastWarning(res.message);
          }}
        >-</button>
        <input
          type="number"
          min={1}
          step={1}
          max={maxPackages !== undefined ? (maxPackages > 0 ? maxPackages : 1) : undefined}
          className="input input-bordered input-xs w-12 sm:w-14 font-mono text-xs font-bold text-center px-2 rounded-lg [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          value={val}
          onWheel={(e) => (e.target as HTMLInputElement).blur()}
          onChange={handleChange}
          onBlur={handleCommit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
        />
        <button
          type="button"
          className="btn btn-circle btn-xs btn-ghost h-6 w-6 min-h-0 text-base-content/70 active:scale-95 transition-transform"
          onClick={() => {
            const res = updateQuantity(item.productVariantId, item.quantity + 1, item.priceTypeId);
            const updatedItem = useCartStore.getState().items.find(i => i.productVariantId === item.productVariantId && i.priceTypeId === item.priceTypeId);
            if (updatedItem) setVal(updatedItem.quantity.toString());
            if (!res.success && res.message) toastWarning(res.message);
          }}
        >+</button>
      </div>
      {factor > 1 && (
        <span className="text-[9px] text-base-content/50 font-mono font-medium leading-none mt-0.5">
          ({totalUnits} {totalUnits === 1 ? 'unid.' : 'unids.'})
        </span>
      )}
    </div>
  );
};

export const NewSalePage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const editSale = location.state?.editSale as SaleResponse | undefined;

  const { hasPermission, userProfile } = useAuthStore();
  const hasSwitchBranchPerm = hasPermission('SWITCH_BRANCH_SALES');
  const canCreateSale = hasPermission('SAL_SALES_CREATE');
  const canProcessPayment = hasPermission('SAL_PROCESS_PAYMENT');
  const canDirectCheckoutByPerm = canCreateSale && canProcessPayment;
  const canAccessPosTerminal = canProcessPayment || hasPermission('POS_TERMINAL_VIEW');
  const canManageShifts = hasPermission('POS_SHIFTS_MANAGE_OWN') || hasPermission('POS_SHIFTS_MANAGE_ALL') || hasPermission('POS_SHIFTS_READ_OWN');

  const { success: toastSuccess, error: toastError, warning: toastWarning } = useToast();

  const [branches, setBranches] = useState<SaleBranchResponse[]>([]);
  const [assignedBranchId, setAssignedBranchId] = useState<string | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [isLoadingInit, setIsLoadingInit] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inactiveSelection, setInactiveSelection] = useState(false);

  // Estado de turno propio (solo se consulta cuando el usuario tiene ambos permisos: vender y cobrar)
  const [activeShift, setActiveShift] = useState<ShiftSummaryResponse | null>(null);
  const [isDirectPayModalOpen, setIsDirectPayModalOpen] = useState(false);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfileResponse | null>(null);
  const [paidSaleForReceipt, setPaidSaleForReceipt] = useState<SaleResponse | null>(null);
  const [autoPrintTicket, setAutoPrintTicket] = useState<boolean>(
    () => localStorage.getItem('auto_print_receipt') === 'true'
  );

  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  const {
    items, addItem, removeItem, updateQuantity, updateDiscount, updatePriceType,
    setBranchId: setCartBranchId, clearCart, getSubtotal, getDiscountedAmount, getTotal
  } = useCartStore();

  const currency = userProfile?.companySettings?.currencyCode || 'USD';
  const inventoryTrackingEnabled =
    (userProfile?.companySettings?.inventoryTrackingAllowedByPlan ?? true)
    && (userProfile?.companySettings?.inventoryTrackingEnabled ?? true);
  const receiptPrintingEnabled = userProfile?.companySettings?.receiptPrintingEnabled ?? true;
  const customerRegistrationEnabled = userProfile?.companySettings?.saleCustomerRegistrationEnabled ?? true;

  const loadActiveShift = useCallback(async () => {
    if (!canDirectCheckoutByPerm) {
      setActiveShift(null);
      return;
    }
    try {
      const shiftData = await posService.getMyActiveShiftSummary();
      setActiveShift(shiftData);
    } catch {
      setActiveShift(null);
    }
  }, [canDirectCheckoutByPerm]);

  useRealtimeRefresh(['POS'], async () => {
    if (canDirectCheckoutByPerm) {
      await loadActiveShift();
    }
  });

  useEffect(() => {
    initView();
    clearCart();
    setSelectedCustomer(null);
    void loadActiveShift();
  }, []);

  const initView = async () => {
    setIsLoadingInit(true);
    setInitError(null);

    if (editSale) {
      setSelectedBranchId(editSale.branchId || '');
      setCartBranchId(editSale.branchId || null);
      if (hasSwitchBranchPerm) {
        try {
          const branchList = await salesService.getBranches();
          setBranches(branchList || []);
          if (branchList && branchList.length > 0) {
            const currentBranch = branchList.find((b) => b.isCurrent);
            setAssignedBranchId(currentBranch ? currentBranch.id : null);
          }
        } catch (_) { }
      }
      try {
        const details = await salesService.getSaleDetails(editSale.id);
        const newCartItems: CartItem[] = [];

        for (const d of details) {
          let productResponse = null;
          try {
            productResponse = await salesService.getProductDetailsById(d.productVariantId, editSale.branchId);
          } catch (err) {
            console.error("Error loading product detail", err);
          }

          if (productResponse && productResponse.activePrices && productResponse.activePrices.length > 0) {
            const activePrice = productResponse.activePrices.find((price) => price.priceTypeId === d.priceTypeId) || productResponse.activePrices[0];
            const factor = activePrice.equivalenceFactor || 1;

            newCartItems.push({
              productVariantId: d.productVariantId,
              productName: d.productName,
              imageUrl: d.imageUrl,
              variantName: d.variantName || d.productName,
              sku: productResponse.sku,
              barCode: '',
              stock: productResponse.availableStock,
              stockTracked: productResponse.stockTracked ?? inventoryTrackingEnabled,
              priceTypeId: activePrice.priceTypeId,
              priceTypeName: activePrice.priceTypeName,
              salePrice: activePrice.salePrice,
              discountPrice: activePrice.discountPrice,
              equivalenceFactor: factor,
              activePrices: productResponse.activePrices,
              quantity: d.receiptQuantity || 1,
              lineTotalDiscount: d.lineTotalDiscount || 0
            });
          }
        }
        useCartStore.getState().setItems(newCartItems);
      } catch (err) {
        setInitError('Error al cargar los detalles de la venta a editar.');
      }
      setIsLoadingInit(false);
      return;
    }

    try {
      if (hasSwitchBranchPerm) {
        const branchList = await salesService.getBranches();
        setBranches(branchList || []);
        if (branchList && branchList.length > 0) {
          const currentBranch = branchList.find((b) => b.isCurrent);
          if (currentBranch) {
            // El usuario tiene una sucursal asignada por defecto (isCurrent: true)
            setAssignedBranchId(currentBranch.id);
            setSelectedBranchId(currentBranch.id);
            setCartBranchId(currentBranch.id);
          } else {
            // Ninguna sucursal tiene isCurrent: true (ej. OWNER sin sucursal fija asignada).
            // Por defecto usamos la primera sucursal de la lista como selección inicial,
            // pero assignedBranchId es null para que siempre se inyecte la sucursal elegida.
            setAssignedBranchId(null);
            const fallbackBranchId = branchList[0].id;
            setSelectedBranchId(fallbackBranchId);
            setCartBranchId(fallbackBranchId);
          }
        } else {
          setInitError('No se encontraron sucursales activas.');
        }
      } else {
        // Usuarios no-OWNER (ej: SELLER): El backend asigna la sucursal del turno activo.
        setAssignedBranchId(null);
        setSelectedBranchId('');
        setCartBranchId(null);
      }
    } catch (err: unknown) {
      if (hasSwitchBranchPerm) {
        setInitError('Error al inicializar las sucursales activas.');
      }
    } finally {
      setIsLoadingInit(false);
    }
  };

  // Determinamos si se requiere enviar el branchId al backend:
  // - Si no tiene permiso de cambio de sucursal -> false (opera bajo su turno natural)
  // - Si no tiene ninguna sucursal asignada (todas isCurrent: false) -> true (se envía la que escogió o la primera por defecto)
  // - Si tiene sucursal asignada pero cambió a otra distinta -> true (se envía la nueva elegida)
  // - Si tiene sucursal asignada y mantiene esa misma -> false (no se envía para usar el contexto nativo del backend)
  const requiresBranchContext = Boolean(
    hasSwitchBranchPerm &&
    selectedBranchId &&
    (!assignedBranchId || selectedBranchId !== assignedBranchId)
  );
  const effectiveBranchId = requiresBranchContext ? selectedBranchId : undefined;

  const handleBranchChange = (branchId: string) => {
    setSelectedBranchId(branchId);
    setCartBranchId(branchId);
    clearCart();
    toastWarning('Se cambió la sucursal. El pedido se ha limpiado.');
  };

  const handleProductSelect = (product: SalesProductResponse) => {
    setInactiveSelection(product.status === false);
    const validPrices = product.activePrices?.filter(p => p.salePrice != null) || [];
    if (validPrices.length === 0) {
      toastError('Este producto no tiene precios activos configurados.');
      return;
    }
    const defaultPrice = validPrices.reduce((prev, curr) => curr.equivalenceFactor < prev.equivalenceFactor ? curr : prev);

    const catalogItem: SalesCatalogItem = {
      productVariantId: product.variantId,
      productName: product.name,
      imageUrl: product.imageUrl,
      variantName: product.nameVariant,
      sku: product.sku,
      barCode: '',
      stock: product.availableStock,
      stockTracked: product.stockTracked ?? inventoryTrackingEnabled,
      priceTypeId: defaultPrice.priceTypeId,
      priceTypeName: defaultPrice.priceTypeName,
      salePrice: defaultPrice.salePrice,
      discountPrice: defaultPrice.discountPrice,
      equivalenceFactor: defaultPrice.equivalenceFactor || 1,
      activePrices: validPrices
    };

    const res = addItem(catalogItem, 1, 0);
    if (!res.success && res.message) {
      toastWarning(res.message);
    } else {
      toastSuccess(`Agregado: ${product.nameVariant}`);
    }
  };

  const handleSelectSuggestion = async (sug: SalesCatalogSuggestionResponse) => {
    try {
      const productResponse = await salesService.getProductDetailsById(sug.variantId, effectiveBranchId);
      if (productResponse) {
        handleProductSelect(productResponse);
      } else {
        toastError('No se pudo cargar la información del producto.');
      }
    } catch (err: unknown) {
      toastError('No se pudo cargar la información del producto seleccionado.');
    }
  };

  const handleScanBarcode = async (scannedCode: string) => {
    if (!scannedCode.trim()) return;
    try {
      let productResponse: SalesProductResponse | null = null;
      try {
        productResponse = await salesService.getProductDetailsByBarcode(scannedCode.trim(), effectiveBranchId);
      } catch {
        try {
          productResponse = await salesService.getProductDetailsBySku(scannedCode.trim(), effectiveBranchId);
        } catch {
          try {
            productResponse = await salesService.getProductDetailsById(scannedCode.trim(), effectiveBranchId);
          } catch {
            productResponse = null;
          }
        }
      }

      if (productResponse) {
        handleProductSelect(productResponse);
      } else {
        toastError(`No se encontró ningún producto con código "${scannedCode}"`);
      }
    } catch (err: unknown) {
      toastError(`No se encontró ningún producto con código "${scannedCode}"`);
    }
  };



  const branchSelectorMode = resolveBranchSelectorMode(hasSwitchBranchPerm, branches.length);
  const checkoutState = resolveNewSaleCheckoutState({
    isEditMode: !!editSale,
    canCreateSale,
    canProcessPayment,
    activeShift,
    selectedBranchId: selectedBranchId || null
  });

  const validateCartBeforeSubmit = () => {
    const currentItems = useCartStore.getState().items;
    if (currentItems.length === 0) {
      toastError('El carrito está vacío. Agregue al menos un producto.');
      return null;
    }

    const invalidDiscount = currentItems.find((item) => item.discountError
      || toCents(item.lineTotalDiscount) > toCents(getMaximumLineDiscount(item, item.quantity)));
    if (invalidDiscount) {
      toastWarning(invalidDiscount.discountError || 'Revisa el descuento del producto.');
      return null;
    }
    return currentItems;
  };

  const printReceiptJob = async (sale: SaleResponse) => {
    if (!receiptPrintingEnabled) return;
    try {
      await hardwareService.createPrintJob({
        jobType: HwPrintJobTypeCode.RECEIPT_PRINT,
        payload: {
          saleId: sale.id,
          invoiceNumber: sale.saleNumber,
          customer: sale.customer?.fullName || sale.customer?.firstName || 'Consumidor Final',
          total: sale.totalAmount,
          openDrawer: true,
        },
      });
      toastSuccess(`Ticket #${sale.saleNumber || ''} enviado a la impresora.`);
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      toastError(errorObj.response?.data?.message || 'Error al imprimir ticket.');
    }
  };

  const handleDirectCheckoutSubmit = async (payments: { paymentType: number; amount: number }[]) => {
    const currentItems = validateCartBeforeSubmit();
    if (!currentItems || !activeShift) {
      throw new Error('No se pudo validar el carrito o el turno activo.');
    }

    return salesService.directCheckout({
      branchId: requiresBranchContext ? selectedBranchId : null,
      customerId: customerRegistrationEnabled && selectedCustomer ? selectedCustomer.id : null,
      shiftId: activeShift.id,
      expectedTotalAmount: roundToTwo(getTotal()),
      details: currentItems.map(i => ({
        productVariantId: i.productVariantId,
        priceTypeId: i.priceTypeId,
        receiptQuantity: i.quantity,
        lineTotalDiscount: i.lineTotalDiscount || 0
      })),
      payments
    });
  };

  const handleDirectPaymentSuccess = (_saleId: string, _saleNumber?: string, completedSale?: SaleResponse) => {
    clearCart();
    setSelectedCustomer(null);
    void loadActiveShift();

    if (completedSale && receiptPrintingEnabled) {
      if (autoPrintTicket) {
        void printReceiptJob(completedSale);
      } else {
        setPaidSaleForReceipt(completedSale);
      }
    }
  };

  const handlePrimaryAction = () => {
    if (checkoutState.mode === 'DIRECT_CHECKOUT') {
      const currentItems = validateCartBeforeSubmit();
      if (!currentItems) return;
      setIsDirectPayModalOpen(true);
      return;
    }
    void handleSendToRegister();
  };

  const handleSendToRegister = async () => {
    if (isSubmitting) return;
    const currentItems = validateCartBeforeSubmit();
    if (!currentItems) return;

    setIsSubmitting(true);
    try {
      const payload: CreateSaleRequest = {
        branchId: requiresBranchContext ? selectedBranchId : null,
        expectedTotalAmount: roundToTwo(getTotal()),
        details: currentItems.map(i => ({
          productVariantId: i.productVariantId,
          priceTypeId: i.priceTypeId,
          receiptQuantity: i.quantity,
          lineTotalDiscount: i.lineTotalDiscount || 0
        }))
      };

      if (editSale) {
        await salesService.updatePendingSale(editSale.id, payload);
        toastSuccess('Venta pendiente actualizada con éxito.');
        clearCart();
        navigate('/sales/history');
      } else {
        await salesService.createSale(payload);
        toastSuccess('¡Venta registrada con éxito y enviada a Caja!');
        clearCart();
      }
    } catch (err: unknown) {
      const msg = getPosOperationMessage(err, 'No se pudo guardar la venta.');
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingInit) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="alert alert-error max-w-lg mx-auto mt-8">
        <AlertCircle size={24} />
        <span>{initError}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-base-100 p-4 sm:p-6 rounded-2xl border border-base-200 shadow-sm">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-base-content flex items-center gap-2">
            <ShoppingCart className="text-primary shrink-0" size={26} /> {editSale ? `Editar Venta ${editSale.saleNumber || ''}` : 'Nueva Venta (Registro)'}
          </h1>
          <p className="text-xs sm:text-sm text-base-content/60 mt-1">
            {editSale ? 'Modifica los productos y cantidades de la venta.' : 'Busca y selecciona productos para armar el pedido antes de enviar a caja.'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full sm:w-auto sm:justify-end">
          {/* Fila 1 (mobile): Caja Activa + Apertura | o Caja cerrada a ancho completo */}
          {canDirectCheckoutByPerm && activeShift ? (
            <>
              <div
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border h-[52px] w-full sm:w-auto min-w-0 sm:shrink-0 ${
                  checkoutState.shiftStatus === 'ACTIVE_OTHER_BRANCH'
                    ? 'bg-warning/10 border-warning/30'
                    : 'bg-base-200/50 border-base-200'
                }`}
                title={
                  checkoutState.shiftStatus === 'ACTIVE_OTHER_BRANCH'
                    ? `Tu turno abierto pertenece a ${activeShift.branchName}. Para cobrar directo aquí, selecciona esa sucursal.`
                    : `Caja activa: ${activeShift.cashName}`
                }
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <ShoppingCart size={16} />
                </div>
                <div className="min-w-0 leading-tight flex-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-base-content/50 block truncate">
                    Caja Activa
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-base-content truncate block sm:max-w-[150px]">
                    {activeShift.cashName || 'Sin Caja'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-base-200/50 border border-base-200 h-[52px] w-full sm:w-auto min-w-0 sm:shrink-0">
                <div className="w-8 h-8 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                  <Clock size={16} />
                </div>
                <div className="min-w-0 leading-tight flex-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-base-content/50 block truncate">
                    Apertura
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-base-content font-mono truncate block">
                    {activeShift.openedAt ? formatTimeForUser(activeShift.openedAt) : '--:--'}
                  </span>
                </div>
              </div>
            </>
          ) : canDirectCheckoutByPerm ? (
            canManageShifts ? (
              <Link
                to="/pos/shifts"
                className="col-span-2 sm:col-span-1 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-warning/10 border border-warning/30 hover:bg-warning/20 transition-colors h-[52px] w-full sm:w-auto min-w-0 sm:shrink-0"
                title="No tienes un turno abierto. Haz clic para ir a Turnos y Arqueos."
              >
                <div className="w-8 h-8 rounded-lg bg-warning/20 text-warning flex items-center justify-center shrink-0">
                  <ShoppingCart size={16} />
                </div>
                <div className="min-w-0 leading-tight flex-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-warning block truncate">
                    Turno POS
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-base-content truncate block">
                    Caja cerrada
                  </span>
                </div>
              </Link>
            ) : (
              <div className="col-span-2 sm:col-span-1 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-base-200/60 border border-base-300 h-[52px] w-full sm:w-auto min-w-0 sm:shrink-0">
                <div className="w-8 h-8 rounded-lg bg-base-300/70 text-base-content/50 flex items-center justify-center shrink-0">
                  <ShoppingCart size={16} />
                </div>
                <div className="min-w-0 leading-tight flex-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-base-content/50 block truncate">
                    Turno POS
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-base-content/70 truncate block">
                    Caja cerrada
                  </span>
                </div>
              </div>
            )
          ) : null}

          {/* Fila 2 (mobile): Terminal de Cobro + Sucursal */}
          {canAccessPosTerminal && (
            <ComerziaButton
              variant="ghost"
              label="Terminal de Cobro"
              responsive={false}
              tooltip="Terminal de Cobro"
              icon={<Monitor size={17} className="text-primary shrink-0" />}
              className={`${branchSelectorMode === 'HIDDEN' ? 'col-span-2 sm:col-span-1' : ''} font-semibold rounded-xl border border-base-300 hover:border-primary hover:bg-primary/10 transition-all text-xs sm:text-sm px-2.5 sm:px-4 min-w-0 w-full sm:w-auto sm:shrink-0 h-[52px] justify-center`}
              onClick={() => navigate('/pos/terminal')}
            />
          )}

          {/* Sucursal: chip estático si solo hay 1 activa, selector si hay más de 1 */}
          {branchSelectorMode === 'STATIC' && branches[0] && (
            <div
              className={`${!canAccessPosTerminal ? 'col-span-2 sm:col-span-1' : ''} flex items-center gap-2.5 px-3 py-2 rounded-xl bg-base-200/50 border border-base-200 h-[52px] w-full sm:w-auto min-w-0 sm:shrink-0 sm:max-w-xs`}
              title={branches[0].name}
            >
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Store size={16} />
              </div>
              <div className="min-w-0 leading-tight flex-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-base-content/50 block truncate">
                  Sucursal
                </span>
                <span className="text-xs sm:text-sm font-bold text-base-content truncate block">
                  {branches[0].name}
                </span>
              </div>
            </div>
          )}

          {branchSelectorMode === 'SELECT' && (
            <div className={`${!canAccessPosTerminal ? 'col-span-2 sm:col-span-1' : ''} flex items-center gap-2 bg-base-200/50 px-2.5 py-2 rounded-xl border border-[#d1d5db] dark:border-white/200 hover:border-primary transition-all w-full sm:w-auto sm:max-w-xs min-w-0 sm:shrink-0 h-[52px]`}>
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Store size={16} />
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <select
                  className="select select-bordered select-xs sm:select-sm w-full bg-base-100 font-bold text-xs sm:text-sm text-base-content truncate pl-2 sm:pl-3 pr-6 sm:pr-8 focus:border-primary focus:outline-none"
                  value={selectedBranchId}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  disabled={!!editSale}
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id} title={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Búsqueda de Productos y Tabla de Carrito (Ancho Completo) */}
      <div className="space-y-6">

        {/* Tarjeta de Búsqueda */}
        {/* Componente Buscador Optimizado (Nombre, SKU, Barcode, Cámara) */}
        <div className="bg-base-100 p-4 sm:p-5 rounded-2xl border border-base-200 shadow-sm">
          {inactiveSelection && <InactiveProductNotice />}
          <CommercialProductSearchBar
            onSearchBarcode={handleScanBarcode}
            onSelectSuggestion={handleSelectSuggestion}
            branchId={effectiveBranchId}
            placeholder="Buscar producto por nombre o escanear..."
          />
        </div>

        {/* LISTADO DE PRODUCTOS: MOBILE (Cards independientes) & DESKTOP (Tabla en contenedor) */}
        {items.length === 0 ? (
          <div className="bg-base-100 rounded-2xl border border-base-200 shadow-sm p-8 sm:p-12 flex flex-col items-center justify-center text-center text-base-content/40 space-y-3">
            <ShoppingCart size={44} className="stroke-1 text-base-content/20" />
            <p className="text-sm font-medium">El carrito está vacío</p>
            <p className="text-xs text-base-content/40 max-w-xs">
              Utiliza el buscador superior para agregar productos al pedido actual.
            </p>
          </div>
        ) : (
          <>
            {/* VISTA MOBILE: Cards Independientes en el flujo de la página */}
            <div className="block md:hidden space-y-3">
              {/* Cabecera Mobile */}
              <div className="flex items-center justify-between px-1">
                <span className="font-bold text-xs uppercase tracking-wide text-base-content flex items-center gap-1.5">
                  <ShoppingCart size={15} className="text-primary shrink-0" /> Productos en Pedido ({items.length})
                </span>
                <button
                  type="button"
                  onClick={clearCart}
                  className="btn btn-ghost btn-xs text-error hover:bg-error/10 gap-1 font-semibold"
                  title="Vaciar Carrito"
                >
                  <Trash2 size={13} />
                  Vaciar
                </button>
              </div>

              {/* Listado de Cards de Productos */}
              <div className="space-y-3">
                {items.map((item, idx) => {
                  const maxDiscount = (item.discountPrice != null && item.discountPrice < item.salePrice)
                    ? roundToTwo(item.salePrice - item.discountPrice)
                    : 0;
                  const hasDiscountLimit = maxDiscount > 0;
                  const totalDiscount = item.lineTotalDiscount;
                  const subtotal = getLineSubtotal(item, item.quantity);
                  const finalTotal = roundToTwo(Math.max(0, subtotal - totalDiscount));
                  const isExpanded = !!expandedItems[getCartLineKey(item)];

                  return (
                    <div
                      key={`mobile-${item.productVariantId}-${item.priceTypeId}`}
                      className="p-3.5 space-y-2.5 bg-base-100 rounded-2xl border border-base-200 shadow-sm"
                    >
                      {/* Cabecera de la Card: #, Nombre + Variante en una sola línea y botón X rojo */}
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
                          <span className="badge badge-xs badge-ghost font-mono shrink-0">{idx + 1}</span>
                          <ProductVariantImage src={item.imageUrl} alt={`${item.productName} · ${item.variantName}`} />
                          <div className="min-w-0 flex-1 truncate whitespace-nowrap text-xs sm:text-sm">
                            <span className="font-bold text-base-content">
                              {item.productName}
                            </span>
                            <span className="text-primary font-semibold ml-1.5">
                              · {item.variantName}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productVariantId, item.priceTypeId)}
                          className="btn btn-ghost btn-xs text-error hover:bg-error/10 p-0.5 h-6 w-6 min-h-0 rounded-full shrink-0 flex items-center justify-center transition-colors"
                          title="Eliminar producto"
                        >
                          <X size={15} className="stroke-[2.5]" />
                        </button>
                      </div>

                      {/* Fila Dividida en 3 Espacios: Presentación | Cantidad | Total */}
                      <div className="grid grid-cols-3 gap-2 items-center pt-0.5">
                        {/* 1. Presentación (Tipo de Precio) */}
                        <div className="w-full min-w-0">
                          <select
                            className="select select-bordered select-xs w-full font-bold text-xs text-base-content rounded-lg px-3 truncate"
                            value={item.priceTypeId}
                            onChange={(e) => {
                              const res = updatePriceType(item.productVariantId, e.target.value, item.priceTypeId);
                              if (!res.success && res.message) toastWarning(res.message);
                            }}
                          >
                            {item.activePrices.map(p => {
                              const isDisabled = item.stockTracked !== false && (p.equivalenceFactor || 1) > (item.stock ?? 0);
                              return (
                                <option
                                  key={p.priceTypeId}
                                  value={p.priceTypeId}
                                  disabled={isDisabled}
                                  title={p.priceTypeName}
                                >
                                  {p.priceTypeName} {isDisabled ? '(Sin stock)' : ''}
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        {/* 2. Cantidad */}
                        <div className="flex justify-center w-full min-w-0">
                          <QuantityControl
                            item={item}
                            updateQuantity={updateQuantity}
                            toastWarning={toastWarning}
                          />
                        </div>

                        {/* 3. Total (Importe Final) */}
                        <div className="text-right w-full min-w-0">
                          <span className="text-xs sm:text-sm font-bold font-mono text-primary truncate block">
                            {currency} {finalTotal.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {/* Botón de Descuento (Solo si el tipo de precio lo permite) */}
                      {hasDiscountLimit && (
                        <div className="pt-0.5">
                          <button
                            type="button"
                            onClick={() => setExpandedItems(prev => ({ ...prev, [getCartLineKey(item)]: !prev[getCartLineKey(item)] }))}
                            className={`btn btn-ghost btn-xs gap-1 pl-0 h-5 min-h-0 hover:bg-transparent text-error ${item.lineTotalDiscount > 0 ? 'font-bold' : 'font-semibold text-error/80 hover:text-error'
                              }`}
                          >
                            <Tag size={12} className="text-error shrink-0" />
                            <span className="text-[11px] text-error">
                              {item.lineTotalDiscount > 0
                                ? `Desc: -${currency} ${totalDiscount.toFixed(2)}`
                                : (isExpanded ? 'Cerrar descuento' : '+ Agregar descuento')}
                            </span>
                            {isExpanded ? <ChevronUp size={12} className="text-error" /> : <ChevronDown size={12} className="text-error" />}
                          </button>
                        </div>
                      )}

                      {/* Acordeón Desplegable de Descuento (Contraste notorio y profundidad) */}
                      {hasDiscountLimit && isExpanded && (
                        <div className="bg-base-200/90 dark:bg-base-300/80 rounded-xl p-3 border border-error shadow-sm text-xs mt-1.5 transition-all">
                          <ProductDiscountControl
                            item={item}
                            currency={currency}
                            updateDiscount={updateDiscount}
                            toastWarning={toastWarning}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* VISTA DESKTOP: Tabla completa en contenedor con cabecera */}
            <div className="hidden md:block bg-base-100 rounded-2xl border border-base-200 shadow-sm overflow-hidden">
              <div className="p-3.5 sm:p-4 border-b border-base-200 flex items-center justify-between">
                <span className="font-bold text-xs sm:text-sm uppercase tracking-wide text-base-content flex items-center gap-2">
                  <ShoppingCart size={16} className="text-primary shrink-0" /> Productos en Pedido ({items.length})
                </span>
                <ComerziaButton
                  variant="delete"
                  label="Vaciar Carrito"
                  icon={<Trash2 size={14} />}
                  className="btn-xs px-2 sm:px-3 min-w-0"
                  responsive={true}
                  tooltip="Vaciar Carrito"
                  onClick={clearCart}
                />
              </div>

              <div className="overflow-x-auto">
                <table className="table table-sm w-full">
                  <thead>
                    <tr className="bg-base-200/50 border-b border-base-200 text-xs font-semibold uppercase">
                      <th className="w-8">#</th>
                      <th>Producto</th>
                      <th>Presentación</th>
                      <th className="text-center w-36">Cantidad</th>
                      <th className="text-right">Precio Unit.</th>
                      <th className="text-right">Subtotal</th>
                      <th className="text-right text-error font-bold">Descuento</th>
                      <th className="text-right bg-primary/5 font-bold text-primary">Importe Final</th>
                      <th className="w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => {
                      const maxDiscount = (item.discountPrice != null && item.discountPrice < item.salePrice)
                        ? roundToTwo(item.salePrice - item.discountPrice)
                        : 0;
                      const hasDiscountLimit = maxDiscount > 0;
                      const totalDiscount = item.lineTotalDiscount;
                      const subtotal = getLineSubtotal(item, item.quantity);
                      const finalTotal = roundToTwo(Math.max(0, subtotal - totalDiscount));

                      return (
                        <tr key={`desktop-${item.productVariantId}-${item.priceTypeId}`} className="hover border-b border-base-200/50">
                          <td className="font-mono text-xs text-base-content/50">{idx + 1}</td>
                          <td>
                            <div className="flex items-center gap-2">
                              <ProductVariantImage src={item.imageUrl} alt={`${item.productName} - ${item.variantName}`} />
                              <div className="flex flex-col gap-1 min-w-[150px]">
                                <span className="font-semibold text-sm leading-tight">{item.productName} | {item.variantName}</span>
                                <span className="text-[11px] text-base-content/50 font-mono">SKU: {item.sku}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <select
                              className="select select-bordered select-xs w-full max-w-[120px] px-3"
                              value={item.priceTypeId}
                              onChange={(e) => {
                                const res = updatePriceType(item.productVariantId, e.target.value, item.priceTypeId);
                                if (!res.success && res.message) toastWarning(res.message);
                              }}
                            >
                              {item.activePrices.map(p => {
                                const isDisabled = item.stockTracked !== false && (p.equivalenceFactor || 1) > (item.stock ?? 0);
                                return (
                                  <option
                                    key={p.priceTypeId}
                                    value={p.priceTypeId}
                                    disabled={isDisabled}
                                  >
                                    {p.priceTypeName} {isDisabled ? '(Sin stock)' : ''}
                                  </option>
                                );
                              })}
                            </select>
                          </td>
                          <td>
                            <QuantityControl
                              item={item}
                              updateQuantity={updateQuantity}
                              toastWarning={toastWarning}
                            />
                          </td>
                          <td className="font-mono text-sm text-right text-base-content/70">
                            {currency} {item.salePrice.toFixed(2)}
                          </td>
                          <td className="font-mono text-sm text-right text-base-content/70">
                            {currency} {subtotal.toFixed(2)}
                          </td>
                          <td className="text-right">
                            {hasDiscountLimit ? (
                              <div className="flex flex-col items-end gap-1">
                                {!expandedItems[getCartLineKey(item)] ? (
                                  <button
                                    type="button"
                                    onClick={() => setExpandedItems(prev => ({ ...prev, [getCartLineKey(item)]: true }))}
                                    className={`btn btn-ghost btn-xs gap-1 pl-0 h-5 min-h-0 hover:bg-transparent text-error ${item.lineTotalDiscount > 0 ? 'font-bold' : 'font-semibold text-error/80 hover:text-error'}`}
                                  >
                                    <Tag size={12} className="text-error shrink-0" />
                                    <span className="text-[11px] text-error whitespace-nowrap">
                                      {item.lineTotalDiscount > 0
                                        ? `Desc: -${currency} ${totalDiscount.toFixed(2)}`
                                        : '+ Agregar descuento'}
                                    </span>
                                    <ChevronDown size={12} className="text-error" />
                                  </button>
                                ) : (
                                  <div className="bg-base-200/90 dark:bg-base-300/80 rounded-xl p-2 border border-error shadow-sm text-xs flex flex-col items-end gap-1 relative">
                                    <button
                                      type="button"
                                      className="btn btn-ghost btn-xs min-h-0 h-5 w-5 p-0 rounded-full text-base-content/40 hover:text-error absolute -top-2 -right-2 bg-base-100 border border-base-300 shadow-xs"
                                      onClick={() => setExpandedItems(prev => ({ ...prev, [getCartLineKey(item)]: false }))}
                                      title="Cerrar opciones de descuento"
                                    >
                                      <X size={12} />
                                    </button>
                                    <ProductDiscountControl
                                      item={item}
                                      currency={currency}
                                      updateDiscount={updateDiscount}
                                                toastWarning={toastWarning}
                                      compact={true}
                                    />
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-base-content/30 font-mono">-</span>
                            )}
                          </td>
                          <td className="font-bold text-sm font-mono text-right bg-primary/5 text-primary">
                            {currency} {finalTotal.toFixed(2)}
                          </td>
                          <td className="text-right">
                            <button
                              type="button"
                              onClick={() => removeItem(item.productVariantId, item.priceTypeId)}
                              className="btn btn-ghost btn-xs text-error hover:bg-error/10 p-1 h-6 w-6 min-h-0 rounded-full flex items-center justify-center ml-auto transition-colors"
                              title="Eliminar producto"
                            >
                              <X size={15} className="stroke-[2.5]" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Resumen del Pedido en la Parte Inferior (Minimalista) */}
      <div className="bg-base-100 p-4 sm:p-6 rounded-2xl border border-base-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-end justify-between gap-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-bold text-base-content text-sm uppercase tracking-wide">
            Total del Pedido
          </h2>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl sm:text-5xl font-mono font-black text-primary tracking-tight">
              {currency} {getTotal().toFixed(2)}
            </span>
            <span className="text-sm font-medium text-base-content/50 uppercase tracking-wide">Final</span>
          </div>
          {(getDiscountedAmount() > 0 || getSubtotal() > 0) && (
            <div className="flex items-center gap-3 text-xs sm:text-sm mt-2 font-medium">
              <span className="text-base-content/60">Subtotal: <span className="font-mono text-base-content">{currency} {getSubtotal().toFixed(2)}</span></span>
              {getDiscountedAmount() > 0 && (
                <span className="text-error">Descuento: <span className="font-mono">-{currency} {getDiscountedAmount().toFixed(2)}</span></span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-end w-full md:w-auto shrink-0">
          <ComerziaButton
            variant="primary"
            label={checkoutState.buttonLabel}
            icon={checkoutState.mode === 'DIRECT_CHECKOUT' ? <Banknote size={24} /> : <ArrowRight size={24} />}
            className="shadow-xl shadow-primary/20 text-base sm:text-lg font-bold py-4 px-8 w-full md:w-auto h-auto rounded-2xl"
            disabled={items.length === 0 || isSubmitting}
            isLoading={isSubmitting}
            onClick={handlePrimaryAction}
          />
        </div>
      </div>

      {/* Modal de Cobro Directo (Atómico) */}
      <PaySaleModal
        isOpen={isDirectPayModalOpen}
        onClose={() => setIsDirectPayModalOpen(false)}
        sale={null}
        shiftId={activeShift?.id || ''}
        onPaymentSuccess={handleDirectPaymentSuccess}
        directSummary={{
          totalAmount: roundToTwo(getTotal()),
          itemCount: items.length,
          discountedAmount: roundToTwo(getDiscountedAmount())
        }}
        onDirectCheckout={handleDirectCheckoutSubmit}
        customerRegistrationEnabled={customerRegistrationEnabled}
        selectedCustomer={selectedCustomer}
        onOpenCustomerModal={() => setIsCustomerModalOpen(true)}
        onClearCustomer={() => setSelectedCustomer(null)}
      />

      {/* Modal de Selección / Registro de Cliente Opcional antes del Cobro Directo */}
      {customerRegistrationEnabled && (
        <RegisterSaleCustomerModal
          isOpen={isCustomerModalOpen}
          onClose={() => setIsCustomerModalOpen(false)}
          saleId={null}
          selectionMode={true}
          onCustomerSelected={(customer) => setSelectedCustomer(customer)}
          onSuccess={() => {}}
        />
      )}

      {/* Modal: Éxito de Cobro e Impresión de Ticket (igual que en Terminal de Cobro) */}
      {receiptPrintingEnabled && paidSaleForReceipt && (
        <ComerziaModal
          isOpen={!!paidSaleForReceipt}
          onClose={() => setPaidSaleForReceipt(null)}
          title={
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 size={22} />
              <span className="font-bold text-lg text-base-content">¡Cobro Completado con Éxito!</span>
            </div>
          }
          size="sm"
        >
          <div className="space-y-4">
            <div className="p-4 bg-success/10 rounded-2xl border border-success/20 text-center">
              <p className="text-xs text-base-content/60 font-semibold uppercase tracking-wider">Venta Registrada</p>
              <h3 className="text-2xl font-black font-mono text-base-content mt-0.5">
                {paidSaleForReceipt.saleNumber ? `#${paidSaleForReceipt.saleNumber}` : 'Finalizada'}
              </h3>
              <p className="text-sm font-bold text-success font-mono mt-1">
                {currency} {paidSaleForReceipt.totalAmount.toFixed(2)}
              </p>
            </div>

            <div className="p-3 bg-base-200/50 rounded-xl border border-base-200 flex items-center justify-between">
              <span className="text-xs text-base-content/80 font-medium">
                Imprimir ticket automáticamente al cobrar
              </span>
              <ComerziaSwitch
                checked={autoPrintTicket}
                onChange={() => {
                  const newVal = !autoPrintTicket;
                  setAutoPrintTicket(newVal);
                  localStorage.setItem('auto_print_receipt', String(newVal));
                }}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-base-200">
              <BtnCancel
                label="Cerrar"
                onClick={() => setPaidSaleForReceipt(null)}
                responsive={true}
                className="w-full sm:w-1/2"
              />
              <BtnPrint
                label="Imprimir Ticket"
                onClick={async () => {
                  await printReceiptJob(paidSaleForReceipt);
                  setPaidSaleForReceipt(null);
                }}
                responsive={true}
                className="w-full sm:w-1/2"
              />
            </div>
          </div>
        </ComerziaModal>
      )}
    </div>
  );
};
