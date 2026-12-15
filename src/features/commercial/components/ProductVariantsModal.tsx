import { ComerziaRowNumber } from '../../../components/ui/ComerziaRowNumber';
import { ProductVariantImage } from './ProductVariantImage';
import { isTransientRefreshFailure } from '../../realtime/utils/refreshErrors';
import { useRealtimeRefresh } from '../../realtime/hooks/useRealtimeRefresh';
import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ComerziaModal } from '../../../components/ui/ComerziaModal';
import { ComerziaTable, PAGE_SIZE_OPTIONS, type Column, type TablePaginationConfig } from '../../../components/ui/ComerziaTable';
import { ComerziaButton } from '../../../components/ui/ComerziaButton';
import { commercialService } from '../services/commercialService';
import type { ProductVariantResponse } from '../types/commercial';
import { useAuthStore } from '../../../stores/useAuthStore';
import { isEffectiveInventoryTrackingEnabled } from '../../../utils/menuFilter';
import { EditVariantModal } from './EditVariantModal';
import { VariantPricesModal } from './VariantPricesModal';
import { ConfirmationModal } from '../../../components/ui/ConfirmationModal';
import { ComerziaImageViewer } from '../../../components/ui/ComerziaImageViewer';
import { BtnCreate } from '../../../components/ui/CrudButtons';
import { useToast } from '../../../context/ToastContext';
import { ComerziaContextMenu, ContextMenuItem } from '../../../components/ui/ComerziaContextMenu';
import { Edit, Trash2, DollarSign, Search, ArrowRightLeft, History, Eye, Barcode, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { getCatalogErrorMessage } from '../utils/catalogErrorMessages';
import { useUrlParams } from '../../../hooks/useUrlState';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  productId: string;
  productName: string;
}

export const ProductVariantsModal = ({ isOpen, onClose, productId, productName }: Props) => {
  useRealtimeRefresh(['PRODUCT'], async () => {
    if (isOpen && productId) await loadData(true);
  });

  const navigate = useNavigate();
  const { getParam, setParams } = useUrlParams();

  // URL state: IDs son strings ofuscados
  const urlPricesVariantId = getParam('pricesVariant');
  const urlEditVariantId = getParam('editVariant');

  const [data, setData] = useState<ProductVariantResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(5);
  const [totalElements, setTotalElements] = useState(0);
  const loadRequest = useRef(0);
  const totalPages = Math.max(1, Math.ceil(totalElements / size));

  const { hasPermission, userProfile } = useAuthStore();
  const canManage = hasPermission('COM_CATALOG_MANAGE');
  const canReadPrices = hasPermission('COM_PRICES_READ');
  const canManagePrices = hasPermission('COM_PRICES_MANAGE');
  const canManageStock = hasPermission('COM_STOCK_MANAGE');
  const inventoryTrackingEnabled = isEffectiveInventoryTrackingEnabled(userProfile?.companySettings);
  const { error: toastError, success: toastSuccess } = useToast();

  const [variantToDelete, setVariantToDelete] = useState<ProductVariantResponse | null>(null);
  const [isCreatingVariant, setIsCreatingVariant] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Derivar variantes seleccionadas desde la URL
  const selectedVariantToPrices = useMemo(() => {
    if (!urlPricesVariantId) return null;
    return data.find(v => v.id === urlPricesVariantId) || null;
  }, [data, urlPricesVariantId]);

  const selectedVariantToEdit = useMemo(() => {
    if (!urlEditVariantId) return null;
    return data.find(v => v.id === urlEditVariantId) || null;
  }, [data, urlEditVariantId]);

  const [viewingImage, setViewingImage] = useState<{ isOpen: boolean; url: string; title: string }>({
    isOpen: false,
    url: '',
    title: ''
  });
  const [contextMenu, setContextMenu] = useState<{ isOpen: boolean; x: number; y: number; isCentered?: boolean; row: ProductVariantResponse | null }>({ isOpen: false, x: 0, y: 0, isCentered: false, row: null });

  useEffect(() => {
    if (isOpen && productId) {
      loadData();
    }
    return () => { loadRequest.current++; };
  }, [isOpen, productId, page, size, canManage]);

  const loadData = async (background = false) => {
    const requestId = ++loadRequest.current;
    if (!background) setIsLoading(true);
    try {
      const activeOnly = canManage ? false : undefined;
      const res = await commercialService.getVariantsByProduct(productId, page, size, activeOnly);
      if (requestId !== loadRequest.current) return;
      const lastPage = Math.max(0, Math.ceil(res.totalElements / size) - 1);
      if (page > lastPage) {
        setPage(lastPage);
        return;
      }
      setData(res.content);
      setTotalElements(res.totalElements);
    } catch (e) {
      if (requestId !== loadRequest.current) return;
      const preserveData = background && isTransientRefreshFailure(e);
      console.error(e);
      if (!preserveData) setData([]);
    } finally {
      if (requestId === loadRequest.current) setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!variantToDelete) return;
    setIsDeleting(true);
    try {
      await commercialService.deleteProductVariant(variantToDelete.id);
      toastSuccess("Variante eliminada exitosamente");
      loadData();
      setVariantToDelete(null);
    } catch (e: any) {
      toastError(getCatalogErrorMessage(e, "Error al eliminar la variante"));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleNavigate = (path: string) => {
    setContextMenu(prev => ({ ...prev, isOpen: false }));
    if (contextMenu.isCentered) {
      onClose();
      navigate(path);
    } else {
      window.open(path, '_blank');
    }
  };

  const columns: Column<ProductVariantResponse>[] = [
    {
      header: 'Imagen',
      render: (row) => (
        <div 
          className={`w-10 h-10 rounded-lg bg-base-200 overflow-hidden border border-base-300 transition-transform ${
            row.imageUrl ? 'cursor-pointer hover:scale-105 shadow-xs' : ''
          }`}
          title={row.imageUrl ? "Doble clic o doble toque para ampliar" : undefined}
        >
          {row.imageUrl ? (
            <ProductVariantImage src={row.imageUrl} alt={row.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-base-content/30 text-[10px]">Sin img</div>
          )}
        </div>
      )
    },
    { header: 'Nombre', accessorKey: 'name' },
    { header: 'SKU', accessorKey: 'sku' },
    { header: 'Cod. Barras', accessorKey: 'barCode' },
    { 
      header: 'Estado', 
      render: (row) => (
        <span className={`badge badge-sm ${row.status ? 'badge-success' : 'badge-error'}`}>
          {row.status ? 'Activo' : 'Inactivo'}
        </span>
      )
    }
  ];

  const pagination: TablePaginationConfig = {
    currentPage: page,
    pageSize: size,
    totalElements,
    totalPages,
    onPageChange: setPage,
    onPageSizeChange: newSize => {
      setSize(newSize);
      setPage(0);
    }
  };

  return (
    <>
      <ComerziaModal
        isOpen={isOpen}
        onClose={onClose}
        title={`Variantes de ${productName}`}
        size="xl"
        variant="view"
      >
        <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          {canManage && (
            <BtnCreate onClick={() => setIsCreatingVariant(true)} label="Añadir Variante" className="w-full sm:w-auto" />
          )}
        </div>

        {/* VISTA DESKTOP: TABLA */}
        <div className="hidden md:block">
          <ComerziaTable
            data={data}
            columns={columns}
            isLoading={isLoading}
            pagination={pagination}
            showRowNumbers={true}
            onRowContextMenu={(e, row) => {
              e.preventDefault();
              setContextMenu({ isOpen: true, x: e.clientX, y: e.clientY, isCentered: false, row });
            }}
          />
        </div>

        {/* VISTA MOBILE: CARDS */}
        <div className="block md:hidden space-y-3">
          {isLoading ? (
            <div className="py-8 text-center">
              <span className="loading loading-spinner loading-md text-primary"></span>
            </div>
          ) : data.length === 0 ? (
            <div className="text-center py-6 text-base-content/50 bg-base-100 rounded-2xl border border-base-200 text-xs">
              No hay variantes registradas para este producto.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.map((variant, index) => (
                <div
                  key={variant.id}
                  onClick={() => {
                    setContextMenu({ isOpen: true, x: 0, y: 0, isCentered: true, row: variant });
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setContextMenu({ isOpen: true, x: e.clientX, y: e.clientY, isCentered: false, row: variant });
                  }}
                  className="bg-base-100 p-3.5 rounded-2xl border border-base-200 shadow-xs space-y-2 text-xs select-none cursor-pointer hover:border-primary/40 active:scale-[0.99] transition-all"
                >
                  <div className="flex items-center gap-3">
                    <ComerziaRowNumber value={page * size + index + 1} />
                    <div 
                      className="w-14 h-14 rounded-xl bg-base-200 overflow-hidden border border-base-300 shrink-0"
                    >
                      {variant.imageUrl ? (
                        <ProductVariantImage src={variant.imageUrl} alt={variant.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-base-content/30 text-[10px]">Sin img</div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <div className="flex justify-between items-start gap-1.5">
                        <h4 className="font-bold text-sm sm:text-base text-base-content leading-tight">
                          {variant.name}
                        </h4>
                        <span className={`badge badge-xs shrink-0 font-semibold ${variant.status ? 'badge-success' : 'badge-error'}`}>
                          {variant.status ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>

                      {variant.barCode ? (
                        <div className="flex items-center gap-1.5 text-xs text-base-content/70 font-mono mt-1">
                          <Barcode size={15} className="text-base-content/80 shrink-0" />
                          <span className="font-bold tracking-wider">{variant.barCode}</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-base-content/40 italic mt-1">(sin código de barras)</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {totalElements > 0 && (
            <footer className="mt-4 py-3 px-3 bg-base-100 border border-base-200 rounded-2xl shadow-xs" data-purpose="mobile-pagination">
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-base-content/70 mb-3 gap-2 whitespace-nowrap">
                <label className="flex items-center gap-1.5 shrink-0">
                  <span>Mostrar</span>
                  <select
                    aria-label="Variantes por página"
                    value={size}
                    disabled={isLoading}
                    onChange={event => pagination.onPageSizeChange(Number(event.target.value))}
                    className="select select-bordered select-xs text-[11px] sm:text-xs font-semibold bg-base-100 h-6 min-h-6 px-1.5"
                  >
                    {PAGE_SIZE_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                  </select>
                  <span>de {totalElements} registros</span>
                </label>
                <span className="font-semibold text-base-content/80 shrink-0">Página {page + 1} de {totalPages}</span>
              </div>
              <div className="flex items-center justify-center gap-1.5">
                <ComerziaButton variant="ghost" isIconOnly aria-label="Primera página" icon={<ChevronsLeft size={16} />}
                  className="btn-sm min-h-8 h-8 w-8 rounded-lg" disabled={page === 0 || isLoading} onClick={() => setPage(0)} />
                <ComerziaButton variant="ghost" isIconOnly aria-label="Página anterior" icon={<ChevronLeft size={16} />}
                  className="btn-sm min-h-8 h-8 w-8 rounded-lg" disabled={page === 0 || isLoading} onClick={() => setPage(page - 1)} />
                <ComerziaButton variant="ghost" isIconOnly aria-label="Página siguiente" icon={<ChevronRight size={16} />}
                  className="btn-sm min-h-8 h-8 w-8 rounded-lg" disabled={page >= totalPages - 1 || isLoading} onClick={() => setPage(page + 1)} />
                <ComerziaButton variant="ghost" isIconOnly aria-label="Última página" icon={<ChevronsRight size={16} />}
                  className="btn-sm min-h-8 h-8 w-8 rounded-lg" disabled={page >= totalPages - 1 || isLoading} onClick={() => setPage(totalPages - 1)} />
              </div>
            </footer>
          )}
        </div>
      </ComerziaModal>

      <ComerziaContextMenu
        isOpen={contextMenu.isOpen}
        x={contextMenu.x}
        y={contextMenu.y}
        isCentered={contextMenu.isCentered}
        onClose={() => setContextMenu({ ...contextMenu, isOpen: false })}
      >
        {contextMenu.row?.imageUrl && (
          <ContextMenuItem 
            icon={Eye}
            label="Ver Imagen"
            onClick={() => {
              if (contextMenu.row?.imageUrl) {
                setViewingImage({
                  isOpen: true,
                  url: contextMenu.row.imageUrl,
                  title: `${productName} - ${contextMenu.row.name}`
                });
              }
              setContextMenu({ ...contextMenu, isOpen: false });
            }} 
          />
        )}
        <ContextMenuItem 
          icon={Search}
          label={inventoryTrackingEnabled ? "Consultar Stock" : "Consultar Producto"}
          isExternalLink={!contextMenu.isCentered}
          onClick={() => {
            if (contextMenu.row?.barCode) {
              handleNavigate(`/commercial/stock-query?barcode=${encodeURIComponent(contextMenu.row.barCode)}`);
            }
          }} 
        />
        {canManageStock && inventoryTrackingEnabled && (
          <ContextMenuItem 
            icon={ArrowRightLeft}
            label="Movimientos de Stock"
            isExternalLink={!contextMenu.isCentered}
            onClick={() => {
              if (contextMenu.row?.barCode) {
                handleNavigate(`/commercial/stock-movements?barcode=${encodeURIComponent(contextMenu.row.barCode)}`);
              }
            }} 
          />
        )}
        {canManagePrices && (
          <ContextMenuItem 
            icon={History}
            label="Histórico de Precios"
            isExternalLink={!contextMenu.isCentered}
            onClick={() => {
              if (contextMenu.row?.barCode) {
                handleNavigate(`/commercial/prices?barcode=${encodeURIComponent(contextMenu.row.barCode)}`);
              }
            }} 
          />
        )}
        {canReadPrices && (
          <ContextMenuItem 
            icon={DollarSign}
            label="Ver Precios"
            onClick={() => {
              if (contextMenu.row) {
                setParams({ pricesVariant: contextMenu.row.id }, { replace: false });
                setContextMenu({ ...contextMenu, isOpen: false });
              }
            }} 
          />
        )}
        {canManage && (
          <>
            <ContextMenuItem 
              icon={Edit}
              label="Editar Variante"
              onClick={() => {
                if (contextMenu.row) {
                  setParams({ editVariant: contextMenu.row.id }, { replace: false });
                  setContextMenu({ ...contextMenu, isOpen: false });
                }
              }} 
            />
            <ContextMenuItem 
              icon={Trash2}
              label="Eliminar Variante"
              variant="error"
              onClick={() => { setVariantToDelete(contextMenu.row); setContextMenu({ ...contextMenu, isOpen: false }); }} 
            />
          </>
        )}
      </ComerziaContextMenu>

      <VariantPricesModal
        isOpen={Boolean(urlPricesVariantId)}
        onClose={() => setParams({ pricesVariant: null }, { replace: false })}
        variantId={urlPricesVariantId || ''}
        variantName={selectedVariantToPrices?.name || ''}
      />
      <EditVariantModal
        isOpen={Boolean(urlEditVariantId) || isCreatingVariant}
        onClose={() => {
          setParams({ editVariant: null }, { replace: false });
          setIsCreatingVariant(false);
        }}
        variant={selectedVariantToEdit}
        productId={productId}
        productName={productName}
        onSuccess={loadData}
      />
      <ConfirmationModal
        isOpen={!!variantToDelete}
        onClose={() => setVariantToDelete(null)}
        onConfirm={handleDelete}
        title="Eliminar Variante"
        message={`Se dará de baja "${variantToDelete?.name}" junto con sus precios y configuración de sucursales. Sus existencias e históricos se conservarán, pero la variante dejará de estar disponible para vender. ¿Continuar?`}
        isLoading={isDeleting}
      />
      <ComerziaImageViewer
        isOpen={viewingImage.isOpen}
        onClose={() => setViewingImage({ ...viewingImage, isOpen: false })}
        imageUrl={viewingImage.url}
        title={viewingImage.title}
      />
    </>
  );
};
