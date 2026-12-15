import { isTransientRefreshFailure } from '../../realtime/utils/refreshErrors';
import { useRealtimeRefresh } from '../../realtime/hooks/useRealtimeRefresh';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { commercialService } from '../services/commercialService';
import { ComerziaTable, type Column, type TablePaginationConfig } from '../../../components/ui/ComerziaTable';
import { ComerziaBadge } from '../../../components/ui/ComerziaBadge';
import { ComerziaImage } from '../../../components/ui/ComerziaImage';
import type { ProductResponse } from '../types/commercial';
import { ProductVariantsModal } from './ProductVariantsModal';
import { useAuthStore } from '../../../stores/useAuthStore';
import { ConfirmationModal } from '../../../components/ui/ConfirmationModal';
import { useToast } from '../../../context/ToastContext';
import { ComerziaContextMenu, ContextMenuItem } from '../../../components/ui/ComerziaContextMenu';
import { EditProductModal } from './EditProductModal';
import { PrintProductLabelsModal } from './PrintProductLabelsModal';
import { getCatalogErrorMessage } from '../utils/catalogErrorMessages';
import { useUrlParams } from '../../../hooks/useUrlState';
import {
  CARDS_PAGE_SIZE,
  computeLoadedCardsPages,
  hasMoreProducts,
  mergeProductPages,
  type CatalogViewMode
} from '../../../utils/catalogViewMode';
import { 
  Pencil, 
  Trash2, 
  Layers, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  Package,
  Barcode,
  MoreVertical,
  ChevronDown
} from 'lucide-react';

import { PERMISSIONS } from '../../../config/permissions';

interface Props {
  searchTerm?: string;
  categoryId?: string;
  segmentId?: string;
  brandId?: string;
  refreshKey?: number;
  viewMode?: CatalogViewMode;
}

export const ProductTable = ({ 
  searchTerm,
  categoryId, 
  segmentId, 
  brandId, 
  refreshKey = 0,
  viewMode = 'list'
}: Props) => {
  useRealtimeRefresh(['PRODUCT', 'CATEGORY'], async () => {
    await loadData(true);
  });

  const { getParam, setParams } = useUrlParams();

  // URL state: IDs son strings ofuscados
  const urlProductId = getParam('product');
  const urlPrintProductId = getParam('printProduct');
  const urlEditProductId = getParam('editProduct');
  const urlPage = getParam('page');
  const page = urlPage ? Math.max(0, parseInt(urlPage, 10)) : 0;

  const [data, setData] = useState<ProductResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [size, setSize] = useState(5);
  const [cardsPage, setCardsPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const dataLengthRef = useRef(0);
  const requestIdRef = useRef(0);
  dataLengthRef.current = data.length;

  const [selectedProductName, setSelectedProductName] = useState<string>('');

  const { hasPermission, hasRole } = useAuthStore();
  const canManage = hasPermission('COM_CATALOG_MANAGE');
  const canReadInactive = hasPermission('COM_PRODUCTS_READ_ALL');
  const canPrint = hasRole('OWNER') && hasPermission(PERMISSIONS.HARDWARE.PRINT_EXECUTE);
  const { error: toastError, success: toastSuccess } = useToast();

  const [productToDelete, setProductToDelete] = useState<ProductResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Derivar objetos seleccionados a partir de los IDs en la URL
  const productForLabels = useMemo(() => {
    if (!urlPrintProductId) return null;
    return data.find(p => p.id === urlPrintProductId) || null;
  }, [data, urlPrintProductId]);

  const productToEdit = useMemo(() => {
    if (!urlEditProductId) return null;
    return data.find(p => p.id === urlEditProductId) || null;
  }, [data, urlEditProductId]);

  const selectedProduct = useMemo(() => {
    if (!urlProductId) return null;
    return data.find(p => p.id === urlProductId) || null;
  }, [data, urlProductId]);

  const activeProductName = selectedProduct?.name || selectedProductName || '';

  // Menú contextual (Desktop: coordenadas del mouse; Mobile: centrado en pantalla con telón)
  const [contextMenu, setContextMenu] = useState<{
    isOpen: boolean;
    x: number;
    y: number;
    product: ProductResponse | null;
    isCentered: boolean;
  }>({
    isOpen: false,
    x: 0,
    y: 0,
    product: null,
    isCentered: false
  });

  const handleContextMenu = (e: React.MouseEvent, product: ProductResponse) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      product,
      isCentered: false
    });
  };

  const handleMobileCardTap = (e: React.MouseEvent, product: ProductResponse) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      isOpen: true,
      x: 0,
      y: 0,
      product,
      isCentered: true
    });
  };

  const handleVisualCardClick = (e: React.MouseEvent, product: ProductResponse) => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      handleMobileCardTap(e, product);
    } else {
      handleContextMenu(e, product);
    }
  };

  // Reset page a 0 en la URL cuando los filtros o búsqueda cambian
  useEffect(() => {
    if (page !== 0) {
      setParams({ page: null }, { replace: true });
    }
  }, [categoryId, segmentId, brandId, searchTerm]);

  useEffect(() => {
    if (viewMode === 'cards') {
      loadData(false, true);
    } else {
      loadData(false, false);
    }
  }, [categoryId, segmentId, brandId, searchTerm, viewMode === 'list' ? page : 0, viewMode === 'list' ? size : CARDS_PAGE_SIZE, refreshKey, canReadInactive, viewMode]);

  const buildFilterParams = () => {
    const activeOnly = canReadInactive ? false : undefined;
    const cleanSearch = searchTerm?.trim();
    const q = cleanSearch && cleanSearch.length >= 3 ? cleanSearch : undefined;

    return {
      q,
      categoryId: categoryId || undefined,
      segmentId: segmentId || undefined,
      brandId: brandId || undefined,
      activeOnly
    };
  };

  const loadData = async (background = false, resetCards = false) => {
    const currentRequestId = ++requestIdRef.current;
    if (!background) {
      setIsLoading(true);
      setIsLoadingMore(false);
    }
    try {
      const filters = buildFilterParams();

      if (viewMode === 'cards') {
        const loadedPages = resetCards
          ? 1
          : computeLoadedCardsPages(dataLengthRef.current, CARDS_PAGE_SIZE);
        const res = await commercialService.getProducts({
          ...filters,
          page: 0,
          size: loadedPages * CARDS_PAGE_SIZE
        });
        if (currentRequestId !== requestIdRef.current) return;
        setData(res.content);
        setTotalElements(res.totalElements);
        setCardsPage(Math.max(0, loadedPages - 1));
      } else {
        const res = await commercialService.getProducts({
          ...filters,
          page,
          size
        });
        if (currentRequestId !== requestIdRef.current) return;
        setData(res.content);
        setTotalElements(res.totalElements);
      }
    } catch (e) {
      if (currentRequestId !== requestIdRef.current) return;
      const preserveData = background && isTransientRefreshFailure(e);
      console.error(e);
      if (!preserveData) setData([]);
    } finally {
      if (!background && currentRequestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  };

  const handleLoadMore = async () => {
    if (isLoadingMore || isLoading || !hasMoreProducts(data.length, totalElements)) {
      return;
    }

    const nextPage = cardsPage + 1;
    const currentRequestId = ++requestIdRef.current;
    setIsLoadingMore(true);
    try {
      const res = await commercialService.getProducts({
        ...buildFilterParams(),
        page: nextPage,
        size: CARDS_PAGE_SIZE
      });
      if (currentRequestId !== requestIdRef.current) return;
      setData(prev => mergeProductPages(prev, res.content));
      setTotalElements(res.totalElements);
      setCardsPage(nextPage);
    } catch (e) {
      if (currentRequestId !== requestIdRef.current) return;
      console.error(e);
      toastError('No se pudieron cargar más productos');
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setIsLoadingMore(false);
      }
    }
  };

  const handleDelete = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    try {
      await commercialService.deleteProduct(productToDelete.id);
      toastSuccess("Producto eliminado exitosamente");
      loadData();
      setProductToDelete(null);
    } catch (e: any) {
      toastError(getCatalogErrorMessage(e, "Error al eliminar el producto"));
    } finally {
      setIsDeleting(false);
    }
  };

  const totalPages = Math.ceil(totalElements / size);

  const columns: Column<ProductResponse>[] = [
    { 
      header: 'Nombre', 
      accessorKey: 'name',
      render: (row) => (
        <div>
          <span className="font-semibold text-sm text-base-content block">
            {row.name}
          </span>
          {row.brand?.name && (
            <span className="text-[11px] text-base-content/50 block">
              {row.brand.name}
              {row.brand.segment?.name ? ` · ${row.brand.segment.name}` : ''}
            </span>
          )}
        </div>
      )
    },
    { 
      header: 'Descripción', 
      render: (row) => row.description ? (
        <span className="text-sm text-base-content/80">{row.description}</span>
      ) : (
        <span className="text-xs text-base-content/40 italic">(sin descripción)</span>
      )
    },
    { 
      header: 'Tipo de Variante', 
      render: (row) => (
        <span className="badge badge-sm badge-neutral font-semibold border-0 text-[11px]">
          {row.variantName || 'Variante Simple'}
        </span>
      )
    },
    { 
      header: 'Estado', 
      render: (row) => (
        <ComerziaBadge
          label={row.status ? 'Activo' : 'Inactivo'}
          variant={row.status ? 'success' : 'error'}
        />
      )
    }
  ];

  const pagination: TablePaginationConfig = {
    currentPage: page,
    pageSize: size,
    totalElements,
    totalPages,
    onPageChange: (newPage) => {
      setParams({ page: newPage > 0 ? String(newPage) : null }, { replace: true });
    },
    onPageSizeChange: setSize
  };

  const canLoadMore = hasMoreProducts(data.length, totalElements);

  return (
    <>
      {viewMode === 'cards' ? (
        <div className="space-y-4">
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] w-full bg-base-200/70" />
                  <div className="p-3 space-y-2">
                    <div className="h-4 bg-base-200 rounded w-3/4" />
                    <div className="h-3 bg-base-200 rounded w-1/2" />
                    <div className="h-3 bg-base-200 rounded w-full" />
                    <div className="pt-2 border-t border-base-200/70">
                      <div className="h-5 bg-base-200 rounded-md w-20" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : data.length === 0 ? (
            <div className="text-center py-12 text-base-content/50 bg-base-200/40 rounded-2xl border border-base-200/60">
              <Package size={36} className="mx-auto text-base-content/30 mb-2" />
              <p className="text-sm font-medium">No se encontraron productos registrados</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {data.map((product) => (
                  <article
                    key={product.id}
                    onClick={(e) => handleVisualCardClick(e, product)}
                    onContextMenu={(e) => handleContextMenu(e, product)}
                    className="group bg-base-100 rounded-2xl border border-base-200 hover:border-primary/40 hover:shadow-md active:scale-[0.99] transition-all overflow-hidden flex flex-col cursor-pointer select-none"
                  >
                    {/* PORTADA UNIFORME (PRIMERA VARIANTE O PLACEHOLDER DISCRETO) */}
                    <div className="relative aspect-[4/3] w-full bg-base-200/40 border-b border-base-200/70 overflow-hidden flex items-center justify-center">
                      <ComerziaImage
                        src={product.imageUrl}
                        preset="card"
                        alt={product.name}
                        className="w-full h-full object-contain p-2 transition-transform duration-200 [@media(hover:hover)]:group-hover:scale-105"
                        containerClassName="w-full h-full flex items-center justify-center bg-base-200/50 text-base-content/25"
                        fallbackIcon={<Package className="w-9 h-9 text-base-content/25" />}
                      />

                      <div className="absolute top-2 left-2">
                        <ComerziaBadge
                          label={product.status ? 'Activo' : 'Inactivo'}
                          variant={product.status ? 'success' : 'error'}
                        />
                      </div>

                      <button
                        type="button"
                        aria-label={`Opciones para ${product.name}`}
                        onClick={(e) => handleContextMenu(e, product)}
                        className="hidden md:flex absolute top-2 right-2 w-7 h-7 rounded-lg bg-base-100/90 hover:bg-base-100 border border-base-300/60 shadow-xs items-center justify-center text-base-content/70 hover:text-base-content transition-colors"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>

                    {/* DATOS DEL PRODUCTO */}
                    <div className="p-3 flex flex-col flex-1 gap-1.5 min-w-0">
                      <h3 className="text-xs sm:text-sm font-semibold text-base-content leading-snug line-clamp-2">
                        {product.name}
                      </h3>

                      {product.brand?.name && (
                        <span className="text-[11px] text-primary font-medium truncate block">
                          {product.brand.name}
                          {product.brand.segment?.name ? ` · ${product.brand.segment.name}` : ''}
                        </span>
                      )}

                      <p className="text-[11px] sm:text-xs text-base-content/60 line-clamp-2 flex-1">
                        {product.description ? (
                          product.description
                        ) : (
                          <span className="text-base-content/40 italic">(sin descripción)</span>
                        )}
                      </p>

                      <div className="pt-2 mt-1 border-t border-base-200/70 flex items-center justify-between gap-1.5">
                        <span className="badge badge-sm badge-neutral font-semibold border-0 text-[10px] max-w-full truncate">
                          {product.variantName || 'Variante Simple'}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* PAGINACIÓN PROGRESIVA ("CARGAR MÁS") */}
              <footer className="pt-2 flex flex-col items-center gap-2.5">
                <p className="text-xs text-base-content/60 font-medium">
                  Mostrando <span className="font-semibold text-base-content">{data.length}</span> de{' '}
                  <span className="font-semibold text-base-content">{totalElements}</span> productos
                </p>

                {canLoadMore && (
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={isLoadingMore}
                    className="btn btn-outline btn-primary btn-sm rounded-xl px-6 gap-2 min-w-[180px]"
                  >
                    {isLoadingMore ? (
                      <>
                        <span className="loading loading-spinner loading-xs"></span>
                        Cargando...
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4" />
                        Cargar más
                      </>
                    )}
                  </button>
                )}
              </footer>
            </>
          )}
        </div>
      ) : (
        <>
          {/* VISTA DESKTOP: TABLA COMPLETA */}
          <div className="hidden md:block">
            <ComerziaTable
              data={data}
              columns={columns}
              isLoading={isLoading}
              pagination={pagination}
              showRowNumbers={true}
              onRowContextMenu={handleContextMenu}
              rowClassName={() => 'hover:!bg-primary/10 transition-colors cursor-pointer'}
            />
          </div>

          {/* VISTA MOBILE: CARDS COMPACTAS CON TAP DIRECTO AL MENÚ CONTEXTUAL */}
          <div className="block md:hidden space-y-3">
            {isLoading ? (
              <div className="py-12 text-center">
                <span className="loading loading-spinner loading-md text-primary"></span>
                <p className="text-xs text-base-content/50 mt-2">Cargando productos...</p>
              </div>
            ) : data.length === 0 ? (
              <div className="text-center py-10 text-base-content/50 bg-base-200/50 rounded-2xl">
                <Package size={32} className="mx-auto text-base-content/30 mb-2" />
                <p className="text-sm font-medium">No se encontraron productos registrados</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.map((product, index) => (
                  <article
                    key={product.id}
                    onClick={(e) => handleMobileCardTap(e, product)}
                    className="bg-base-100 p-3.5 rounded-2xl border border-base-200 hover:border-base-300 shadow-xs active:scale-[0.99] transition-all flex flex-col gap-2.5 select-none cursor-pointer"
                  >
                    {/* FILA SUPERIOR: NÚMERO, NOMBRE Y ESTADO */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="text-xs font-bold text-base-content/40 w-4 text-center shrink-0 mt-0.5">
                          {page * size + index + 1}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-base-content leading-tight truncate">
                            {product.name}
                          </h3>
                          {product.brand?.name && (
                            <span className="text-[11px] text-primary font-medium block truncate mt-0.5">
                              {product.brand.name}
                              {product.brand.segment?.name ? ` · ${product.brand.segment.name}` : ''}
                            </span>
                          )}
                          <p className="text-xs text-base-content/60 line-clamp-1 mt-0.5">
                            {product.description || <span className="text-xs text-base-content/40 italic">(sin descripción)</span>}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-neutral text-neutral-content tracking-wider uppercase whitespace-nowrap">
                          {product.variantName || 'Variante Simple'}
                        </span>
                        <ComerziaBadge
                          label={product.status ? 'Activo' : 'Inactivo'}
                          variant={product.status ? 'success' : 'error'}
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* PAGINACIÓN MOBILE ESTANDARIZADA */}
            {totalElements > 0 && (
              <footer className="mt-4 pt-3 pb-3 px-3 bg-base-100 border border-base-200 rounded-2xl shadow-xs" data-purpose="mobile-pagination">
                <div className="flex items-center justify-between text-[11px] sm:text-xs text-base-content/70 mb-3 gap-2">
                  <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
                    <span>Mostrar</span>
                    <select
                      value={size}
                      onChange={(e) => {
                        setSize(Number(e.target.value));
                        setParams({ page: null }, { replace: true });
                      }}
                      className="select select-bordered select-xs text-[11px] sm:text-xs font-semibold bg-base-100 h-6 min-h-6 px-1.5"
                    >
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                    </select>
                    <span className="whitespace-nowrap">de {totalElements} registros</span>
                  </div>
                  <span className="font-semibold text-base-content/80 whitespace-nowrap shrink-0">
                    Página {page + 1} de {Math.max(1, totalPages)}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Primera página"
                    disabled={page === 0 || isLoading}
                    onClick={() => setParams({ page: null }, { replace: true })}
                    className="w-8 h-8 rounded-lg border border-base-300 bg-base-100 flex items-center justify-center text-base-content/70 hover:bg-base-200 disabled:opacity-30 transition-colors"
                  >
                    <ChevronsLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Página anterior"
                    disabled={page === 0 || isLoading}
                    onClick={() => setParams({ page: page > 1 ? String(page - 1) : null }, { replace: true })}
                    className="w-8 h-8 rounded-lg border border-base-300 bg-base-100 flex items-center justify-center text-base-content/70 hover:bg-base-200 disabled:opacity-30 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Página siguiente"
                    disabled={page >= totalPages - 1 || isLoading}
                    onClick={() => setParams({ page: String(page + 1) }, { replace: true })}
                    className="w-8 h-8 rounded-lg border border-base-300 bg-base-100 flex items-center justify-center text-base-content/70 hover:bg-base-200 disabled:opacity-30 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Última página"
                    disabled={page >= totalPages - 1 || isLoading}
                    onClick={() => setParams({ page: String(totalPages - 1) }, { replace: true })}
                    className="w-8 h-8 rounded-lg border border-base-300 bg-base-100 flex items-center justify-center text-base-content/70 hover:bg-base-200 disabled:opacity-30 transition-colors"
                  >
                    <ChevronsRight className="w-4 h-4" />
                  </button>
                </div>
              </footer>
            )}
          </div>
        </>
      )}
      
      {/* MENÚ CONTEXTUAL (Centrado en móvil con telón / Posición de mouse en PC) */}
      <ComerziaContextMenu
        isOpen={contextMenu.isOpen}
        x={contextMenu.x}
        y={contextMenu.y}
        isCentered={contextMenu.isCentered}
        onClose={() => setContextMenu(prev => ({ ...prev, isOpen: false }))}
      >
        {contextMenu.product && (
          <>
            <ContextMenuItem 
              icon={Layers}
              label="Ver Variantes"
              onClick={() => {
                if (contextMenu.product) {
                  setSelectedProductName(contextMenu.product.name);
                  setParams({ product: contextMenu.product.id }, { replace: false });
                }
              }}
            />
            {canPrint && (
              <ContextMenuItem 
                icon={Barcode}
                label="Imprimir Etiquetas de Código de Barras"
                onClick={() => {
                  if (contextMenu.product) {
                    setParams({ printProduct: contextMenu.product.id }, { replace: false });
                  }
                }}
              />
            )}
            {canManage && (
              <>
                <ContextMenuItem 
                  icon={Pencil}
                  label="Modificar Producto"
                  onClick={() => { 
                    if (contextMenu.product) {
                      setParams({ editProduct: contextMenu.product.id }, { replace: false });
                    }
                  }} 
                />
                <ContextMenuItem 
                  icon={Trash2}
                  label="Eliminar Producto"
                  variant="error"
                  onClick={() => { 
                    if (contextMenu.product) {
                      setProductToDelete(contextMenu.product); 
                    }
                  }} 
                />
              </>
            )}
          </>
        )}
      </ComerziaContextMenu>

      <ProductVariantsModal 
        key={urlProductId || 'variants'}
        isOpen={Boolean(urlProductId)}
        onClose={() => setParams({ product: null, pricesVariant: null, editVariant: null }, { replace: false })}
        productId={urlProductId || ''}
        productName={activeProductName}
      />
      <PrintProductLabelsModal
        isOpen={Boolean(urlPrintProductId)}
        onClose={() => setParams({ printProduct: null }, { replace: false })}
        product={productForLabels}
      />
      <EditProductModal
        isOpen={Boolean(urlEditProductId)}
        onClose={() => setParams({ editProduct: null }, { replace: false })}
        product={productToEdit}
        onSuccess={() => loadData(false, false)}
      />
      <ConfirmationModal
        isOpen={!!productToDelete}
        onClose={() => setProductToDelete(null)}
        onConfirm={handleDelete}
        title="Eliminar Producto"
        message={`Se dará de baja "${productToDelete?.name}" junto con sus variantes, precios y configuración de sucursales. Sus existencias e históricos se conservarán, pero el producto dejará de estar disponible para vender. ¿Continuar?`}
        isLoading={isDeleting}
      />
    </>
  );
};
