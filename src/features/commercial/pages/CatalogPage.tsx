import { useRealtimeRefresh } from '../../realtime/hooks/useRealtimeRefresh';
import { useState, useEffect } from 'react';
import { commercialService } from '../services/commercialService';
import { ComerziaCreatableSelect } from '../../../components/ui/ComerziaCreatableSelect';
import { ComerziaInput } from '../../../components/ui/ComerziaInput';
import type { CategoryResponse, SegmentResponse, BrandResponse } from '../types/commercial';
import { ProductTable } from '../components/ProductTable';
import { BtnCreate } from '../../../components/ui/CrudButtons';
import { ComerziaButton } from '../../../components/ui/ComerziaButton';
import { CreateFullProductModal } from '../components/CreateFullProductModal';
import { BulkUploadModal } from '../components/BulkUploadModal';
import { useToast } from '../../../context/ToastContext';
import { useAuthStore } from '../../../stores/useAuthStore';
import { Filter, ChevronDown, FileSpreadsheet, Search, X, List, LayoutGrid } from 'lucide-react';
import { getCatalogErrorMessage } from '../utils/catalogErrorMessages';
import { useUrlParams } from '../../../hooks/useUrlState';
import {
  CATALOG_VIEW_MODE_STORAGE_KEY,
  parseCatalogViewMode,
  type CatalogViewMode
} from '../../../utils/catalogViewMode';

export const CatalogPage = () => {
  const { getParam, setParams } = useUrlParams();

  // Filtros sincronizados con la URL (los IDs son strings ofuscados)
  const selectedCategoryId = getParam('category') || '';
  const selectedSegmentId = getParam('segment') || '';
  const selectedBrandId = getParam('brand') || '';
  const urlSearch = getParam('q') || '';

  useRealtimeRefresh(['CATEGORY'], async () => {
    await loadCategories(true);
    if (selectedCategoryId) await loadSegments(selectedCategoryId, true);
    if (selectedSegmentId) await loadBrands(selectedSegmentId, true);
  });

  const { error: toastError, success: toastSuccess } = useToast();
  const { hasPermission, hasRole } = useAuthStore();
  const canManage = hasPermission('COM_CATALOG_MANAGE');
  const canReadInactive = hasPermission('COM_CATALOG_READ_ALL');
  const canBulkUpload = hasPermission('COM_BULK_UPLOAD');
  const canCreateProduct = hasRole('OWNER') || hasRole('BRANCH_MANAGER');

  const [searchTerm, setSearchTerm] = useState(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearch);

  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [segments, setSegments] = useState<SegmentResponse[]>([]);
  const [brands, setBrands] = useState<BrandResponse[]>([]);

  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [isLoadingSegments, setIsLoadingSegments] = useState(false);
  const [isLoadingBrands, setIsLoadingBrands] = useState(false);

  const [showFilters, setShowFilters] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [viewMode, setViewMode] = useState<CatalogViewMode>(() => {
    try {
      return parseCatalogViewMode(localStorage.getItem(CATALOG_VIEW_MODE_STORAGE_KEY));
    } catch {
      return 'list';
    }
  });

  const handleViewModeChange = (nextMode: CatalogViewMode) => {
    setViewMode(nextMode);
    try {
      localStorage.setItem(CATALOG_VIEW_MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignorar si el almacenamiento local no está disponible
    }
  };

  // Debounce para la búsqueda por texto (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Sincronizar el término debounced con la URL (replace: true para no saturar el historial)
  useEffect(() => {
    const cleanSearch = debouncedSearch.trim();
    if (cleanSearch !== urlSearch) {
      setParams({ q: cleanSearch.length > 0 ? cleanSearch : null }, { replace: true });
    }
  }, [debouncedSearch, urlSearch, setParams]);

  // Si la URL cambia externamente (ej: botón Atrás/Adelante), sincronizar input local
  useEffect(() => {
    if (urlSearch !== searchTerm) {
      setSearchTerm(urlSearch);
      setDebouncedSearch(urlSearch);
    }
  }, [urlSearch]);

  useEffect(() => {
    loadCategories();
  }, [canReadInactive]);

  const loadCategories = async (background = false) => {
    if (!background) setIsLoadingCategories(true);
    try {
      const activeOnly = canReadInactive ? false : undefined;
      const res = await commercialService.getCategories(activeOnly);
      setCategories(res);
    } catch (e) {
      console.error(e);
    } finally {
      if (!background) setIsLoadingCategories(false);
    }
  };

  useEffect(() => {
    if (selectedCategoryId) {
      loadSegments(selectedCategoryId);
    } else {
      setSegments([]);
    }
  }, [selectedCategoryId, canManage]);

  const loadSegments = async (categoryId: string, background = false) => {
    if (!background) setIsLoadingSegments(true);
    try {
      const activeOnly = canReadInactive ? false : undefined;
      const res = await commercialService.getSegmentsByCategory(categoryId, activeOnly);
      setSegments(res);
    } catch (e) {
      console.error(e);
    } finally {
      if (!background) setIsLoadingSegments(false);
    }
  };

  useEffect(() => {
    if (selectedSegmentId) {
      loadBrands(selectedSegmentId);
    } else {
      setBrands([]);
    }
  }, [selectedSegmentId, canManage]);

  const loadBrands = async (segmentId: string, background = false) => {
    if (!background) setIsLoadingBrands(true);
    try {
      const activeOnly = canReadInactive ? false : undefined;
      const res = await commercialService.getBrandsBySegment(segmentId, activeOnly);
      setBrands(res);
    } catch (e) {
      console.error(e);
    } finally {
      if (!background) setIsLoadingBrands(false);
    }
  };

  const hasActiveFilters = Boolean(
    selectedCategoryId || selectedSegmentId || selectedBrandId || (debouncedSearch.trim().length >= 3)
  );

  const isHierarchyComplete = Boolean(selectedCategoryId && selectedSegmentId && selectedBrandId);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ENCABEZADO */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-base-content tracking-tight">Catálogo de Productos</h1>
          <p className="text-xs sm:text-sm text-base-content/60 mt-0.5">Administración de catálogo y productos</p>
        </div>
        <div className="flex flex-wrap sm:flex-nowrap gap-2 w-full sm:w-auto">
          {canBulkUpload && (
            <ComerziaButton
              variant="secondary"
              label="Carga Masiva"
              icon={<FileSpreadsheet size={18} />}
              onClick={() => setIsBulkModalOpen(true)}
              className="flex-1 sm:flex-initial"
            />
          )}
          {canCreateProduct && (
            <div
              className={`flex-1 sm:flex-initial ${!isHierarchyComplete ? 'tooltip tooltip-bottom' : ''}`}
              data-tip={!isHierarchyComplete ? 'Selecciona Categoría, Rubro y Marca para habilitar la creación' : undefined}
            >
              <BtnCreate
                label="Nuevo Producto"
                onClick={() => setIsCreateModalOpen(true)}
                disabled={!isHierarchyComplete}
                className="w-full sm:w-auto"
              />
            </div>
          )}
        </div>
      </div>

      {/* TARJETA DE FILTROS COLAPSABLE */}
      <div className="card bg-base-100 p-4 sm:p-5 rounded-2xl shadow-xs border border-base-200">
        <div
          className="flex items-center justify-between cursor-pointer select-none"
          onClick={() => setShowFilters(prev => !prev)}
        >
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-primary" />
            <h2 className="text-base sm:text-lg font-bold text-base-content">Filtros de Búsqueda</h2>
            {hasActiveFilters && (
              <span className="badge badge-primary badge-sm font-semibold">
                Activos
              </span>
            )}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-xs btn-circle text-base-content/70"
            onClick={(e) => {
              e.stopPropagation();
              setShowFilters(prev => !prev);
            }}
            title={showFilters ? "Ocultar filtros" : "Mostrar filtros"}
          >
            <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${showFilters ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {showFilters && (
          <div className="space-y-4 pt-4 border-t border-base-200/60 mt-3 animate-fade-in">
            {/* Buscador de Texto (q >= 3 caracteres) */}
            <div className="w-full">
              <ComerziaInput
                icon={<Search size={18} />}
                placeholder="Buscar por nombre, variante o palabra clave..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                rightAction={
                  searchTerm ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setDebouncedSearch('');
                        setParams({ q: null }, { replace: true });
                      }}
                      className="btn btn-ghost btn-xs btn-circle text-base-content/50 hover:text-base-content"
                      title="Limpiar búsqueda"
                    >
                      <X size={15} />
                    </button>
                  ) : undefined
                }
              />
            </div>

            {/* Selects Jerárquicos en Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <ComerziaCreatableSelect
                label="1. Categoría"
              entityName="Categoría"
              statusChangeMessage={active => `${active ? 'Activar' : 'Desactivar'} esta categoría y sus rubros, marcas, productos y variantes. ¿Continuar?`}
              canManage={canManage}
              options={categories.map(c => ({ value: c.id, label: c.name, status: c.status }))}
              value={selectedCategoryId}
              onChange={(val) => {
                setParams({
                  category: (val as string) || null,
                  segment: null,
                  brand: null
                }, { replace: true });
              }}
              onCreate={async (name) => {
                try {
                  const newCat = await commercialService.createCategory(name);
                  setCategories(prev => [...prev, newCat]);
                  toastSuccess("Categoría creada");
                  return newCat.id;
                } catch (e: any) {
                  toastError(getCatalogErrorMessage(e, "Error al crear la categoría"));
                  throw e;
                }
              }}
              onUpdate={async (id, newLabel, status) => {
                try {
                  await commercialService.updateCategory(id as string, newLabel, status);
                  setCategories(prev => prev.map(c => c.id === id ? { ...c, name: newLabel, status } : c));
                  if (selectedCategoryId) await loadSegments(selectedCategoryId, true);
                  if (selectedSegmentId) await loadBrands(selectedSegmentId, true);
                } catch (e: any) {
                  toastError(getCatalogErrorMessage(e, "Error al actualizar la categoría"));
                  throw e;
                }
              }}
              onDelete={async (id) => {
                try {
                  await commercialService.deleteCategory(id as string);
                  setCategories(prev => prev.filter(c => c.id !== id));
                  if (selectedCategoryId === id) {
                    setParams({ category: null, segment: null, brand: null }, { replace: true });
                  }
                  toastSuccess("Categoría eliminada");
                } catch (e: any) {
                  toastError(getCatalogErrorMessage(e, "Error al eliminar la categoría"));
                  throw e;
                }
              }}
              isLoading={isLoadingCategories}
            />
            <ComerziaCreatableSelect
              label="2. Rubro"
              entityName="Rubro"
              statusChangeMessage={active => `${active ? 'Activar' : 'Desactivar'} este rubro y sus marcas, productos y variantes. ¿Continuar?`}
              canManage={canManage}
              options={segments.map(s => ({ value: s.id, label: s.name, status: s.status }))}
              value={selectedSegmentId}
              onChange={(val) => {
                setParams({
                  segment: (val as string) || null,
                  brand: null
                }, { replace: true });
              }}
              onCreate={async (name) => {
                try {
                  const newSeg = await commercialService.createSegment(name, selectedCategoryId);
                  setSegments(prev => [...prev, newSeg]);
                  toastSuccess("Rubro creado");
                  return newSeg.id;
                } catch (e: any) {
                  toastError(getCatalogErrorMessage(e, "Error al crear rubro"));
                  throw e;
                }
              }}
              onUpdate={async (id, newLabel, status) => {
                try {
                  const existing = segments.find(s => s.id === id);
                  await commercialService.updateSegment(id as string, newLabel, status, existing?.category?.id ?? selectedCategoryId);
                  setSegments(prev => prev.map(s => s.id === id ? { ...s, name: newLabel, status } : s));
                  if (selectedSegmentId) await loadBrands(selectedSegmentId, true);
                } catch (e: any) {
                  toastError(getCatalogErrorMessage(e, "Error al actualizar rubro"));
                  throw e;
                }
              }}
              onDelete={async (id) => {
                try {
                  await commercialService.deleteSegment(id as string);
                  setSegments(prev => prev.filter(s => s.id !== id));
                  if (selectedSegmentId === id) {
                    setParams({ segment: null, brand: null }, { replace: true });
                  }
                  toastSuccess("Rubro eliminado");
                } catch (e: any) {
                  toastError(getCatalogErrorMessage(e, "Error al eliminar rubro"));
                  throw e;
                }
              }}
              disabled={!selectedCategoryId}
              isLoading={isLoadingSegments}
            />
            <ComerziaCreatableSelect
              label="3. Marca"
              entityName="Marca"
              statusChangeMessage={active => `${active ? 'Activar' : 'Desactivar'} esta marca y sus productos y variantes. ¿Continuar?`}
              canManage={canManage}
              options={brands.map(b => ({ value: b.id, label: b.name, status: b.status }))}
              value={selectedBrandId}
              onChange={(val) => {
                setParams({ brand: (val as string) || null }, { replace: true });
              }}
              onCreate={async (name) => {
                try {
                  const newBrand = await commercialService.createBrand(name, selectedSegmentId);
                  setBrands(prev => [...prev, newBrand]);
                  toastSuccess("Marca creada");
                  return newBrand.id;
                } catch (e: any) {
                  toastError(getCatalogErrorMessage(e, "Error al crear marca"));
                  throw e;
                }
              }}
              onUpdate={async (id, newLabel, status) => {
                try {
                  const existing = brands.find(b => b.id === id);
                  await commercialService.updateBrand(id as string, newLabel, status, existing?.segment?.id ?? selectedSegmentId);
                  setBrands(prev => prev.map(b => b.id === id ? { ...b, name: newLabel, status } : b));
                } catch (e: any) {
                  toastError(getCatalogErrorMessage(e, "Error al actualizar marca"));
                  throw e;
                }
              }}
              onDelete={async (id) => {
                try {
                  await commercialService.deleteBrand(id as string);
                  setBrands(prev => prev.filter(b => b.id !== id));
                  if (selectedBrandId === id) {
                    setParams({ brand: null }, { replace: true });
                  }
                  toastSuccess("Marca eliminada");
                } catch (e: any) {
                  toastError(getCatalogErrorMessage(e, "Error al eliminar marca"));
                  throw e;
                }
              }}
              disabled={!selectedSegmentId}
              isLoading={isLoadingBrands}
            />
            </div>
          </div>
        )}
      </div>

      {/* CONTENEDOR DE TABLA / TARJETAS DE PRODUCTOS */}
      <div className="md:bg-base-100 md:p-6 md:rounded-2xl md:shadow-sm md:border md:border-base-200">
        <div className="mb-3 md:mb-4 px-1 md:px-0 flex items-center justify-between gap-2">
          <h2 className="text-sm md:text-lg font-bold text-base-content/70 md:text-base-content uppercase md:capitalize tracking-wider md:tracking-normal">
            Listado de Productos
          </h2>

          <div
            role="group"
            aria-label="Modo de visualización de productos"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-base-200/80 border border-base-300/60"
          >
            <button
              type="button"
              onClick={() => handleViewModeChange('list')}
              aria-label="Vista de lista"
              aria-pressed={viewMode === 'list'}
              title="Vista de lista"
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === 'list'
                  ? 'bg-base-100 text-primary shadow-xs'
                  : 'text-base-content/60 hover:text-base-content hover:bg-base-100/50'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('cards')}
              aria-label="Vista de tarjetas"
              aria-pressed={viewMode === 'cards'}
              title="Vista de tarjetas"
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === 'cards'
                  ? 'bg-base-100 text-primary shadow-xs'
                  : 'text-base-content/60 hover:text-base-content hover:bg-base-100/50'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>

        <ProductTable
          searchTerm={debouncedSearch}
          categoryId={selectedCategoryId}
          segmentId={selectedSegmentId}
          brandId={selectedBrandId}
          refreshKey={refreshKey}
          viewMode={viewMode}
        />
      </div>

      {isCreateModalOpen && (
        <CreateFullProductModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          initialCategoryId={selectedCategoryId}
          initialSegmentId={selectedSegmentId}
          initialBrandId={selectedBrandId}
          onSuccess={() => {
            setRefreshKey(prev => prev + 1);
          }}
        />
      )}

      <BulkUploadModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        onSuccess={() => {
          setRefreshKey(prev => prev + 1);
          loadCategories();
        }}
      />
    </div>
  );
};
