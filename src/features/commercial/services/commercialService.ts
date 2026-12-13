import api from '../../../lib/axios';
import type { 
  CategoryResponse,
  CatalogAvailabilityResponse,
  SegmentResponse, 
  BrandResponse, 
  ProductResponse,
  ProductVariantResponse,
  FamilyResponse,
  PriceTypeResponse,
  CreateFullProductRequest,
  CreateFamilyGroupRequest,
  AddProductsToFamilyRequest,
  ScannerProductResponse,
  ProductVariantIdentityResponse,
  PageStockEntryResponse,
  PagePendingCostEntryResponse,
  CreateStockEntryRequest,
  PageStockAdjustmentResponse,
  CreateInventoryRequest,
  SaveInventoryDraftRequest,
  ApproveInventoryRequest,
  PageProductResponse,
  PageProductVariantResponse,
  PageInventoryResponse,
  PageSalePriceResponse,
  PageSalePriceHistoryResponse,
  SalePriceTrendResponse,
  ChangePriceRequest,
  CreateManualAdjustmentRequest,
  ValuateStockRequest,
  VariantWithPricesResponse,
  SalePriceResponse,
  InventoryResponse,
  BulkProductUploadRequest,
  BulkUploadSummaryResponse,
  PageProductVariantEnrichmentResponse,
  SyncVariantPricesRequest,
  ReplenishmentMetricsResponse,
  PageReplenishmentReportResponse,
  UpdateBranchVariantSettingsRequest,
  ValuationMetricsResponse,
  ValuationChartsResponse,
  PageValuationReportResponse,
  DemandMetricsResponse,
  DemandChartsResponse,
  PageDemandReportResponse,
  StockTransferBranchResponse,
  CreateStockTransferRequest
} from '../types/commercial';

export const commercialService = {
  // Categories
  getCategories: async (activeOnly?: boolean): Promise<CategoryResponse[]> => {
    const params = new URLSearchParams();
    if (activeOnly !== undefined) params.append('activeOnly', String(activeOnly));
    const response = await api.get(`/tenant/categories${params.toString() ? `?${params.toString()}` : ''}`);
    return response.data;
  },
  
  createCategory: async (name: string): Promise<CategoryResponse> => {
    const response = await api.post('/tenant/categories', { name });
    return response.data;
  },

  updateCategory: async (id: string, name: string, status: boolean): Promise<CategoryResponse> => {
    const response = await api.put(`/tenant/categories/${id}`, { name, status });
    return response.data;
  },

  deleteCategory: async (id: string): Promise<void> => {
    await api.delete(`/tenant/categories/${id}`);
  },

  // Segments
  getSegmentsByCategory: async (categoryId: string, activeOnly?: boolean): Promise<SegmentResponse[]> => {
    const params = new URLSearchParams();
    if (activeOnly !== undefined) params.append('activeOnly', String(activeOnly));
    const response = await api.get(`/tenant/segments/category/${categoryId}${params.toString() ? `?${params.toString()}` : ''}`);
    return response.data;
  },

  createSegment: async (name: string, categoryId: string): Promise<SegmentResponse> => {
    const response = await api.post('/tenant/segments', { name, categoryId });
    return response.data;
  },

  updateSegment: async (id: string, name: string, status: boolean, categoryId: string): Promise<SegmentResponse> => {
    const response = await api.put(`/tenant/segments/${id}`, { name, status, categoryId }); 
    return response.data;
  },

  deleteSegment: async (id: string): Promise<void> => {
    await api.delete(`/tenant/segments/${id}`);
  },

  // Brands
  getBrandsBySegment: async (segmentId: string, activeOnly?: boolean): Promise<BrandResponse[]> => {
    const params = new URLSearchParams();
    if (activeOnly !== undefined) params.append('activeOnly', String(activeOnly));
    const response = await api.get(`/tenant/brands/segment/${segmentId}${params.toString() ? `?${params.toString()}` : ''}`);
    return response.data;
  },

  createBrand: async (name: string, segmentId: string): Promise<BrandResponse> => {
    const response = await api.post('/tenant/brands', { name, segmentId });
    return response.data;
  },

  updateBrand: async (id: string, name: string, status: boolean, segmentId: string): Promise<BrandResponse> => {
    const response = await api.put(`/tenant/brands/${id}`, { name, status, segmentId });
    return response.data;
  },

  deleteBrand: async (id: string): Promise<void> => {
    await api.delete(`/tenant/brands/${id}`);
  },

  getProducts: async (filters: { q?: string; categoryId?: string; segmentId?: string; brandId?: string; page?: number; size?: number; activeOnly?: boolean } = {}): Promise<PageProductResponse> => {
    const params = new URLSearchParams();
    if (filters.q && filters.q.trim()) params.append('q', filters.q.trim());
    if (filters.categoryId) params.append('categoryId', filters.categoryId);
    if (filters.segmentId) params.append('segmentId', filters.segmentId);
    if (filters.brandId) params.append('brandId', filters.brandId);
    if (filters.page !== undefined) params.append('page', String(filters.page));
    if (filters.size !== undefined) params.append('size', String(filters.size));
    if (filters.activeOnly !== undefined) params.append('activeOnly', String(filters.activeOnly));
    const response = await api.get(`/tenant/products${params.toString() ? `?${params.toString()}` : ''}`);
    return response.data;
  },

  updateProduct: async (id: string, data: any): Promise<ProductResponse> => {
    const response = await api.put(`/tenant/products/${id}`, data);
    return response.data;
  },

  deleteProduct: async (id: string): Promise<void> => {
    await api.delete(`/tenant/products/${id}`);
  },

  getVariantsByProduct: async (productId: string, page = 0, size = 5, activeOnly?: boolean): Promise<PageProductVariantResponse> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (activeOnly !== undefined) {
      params.append('activeOnly', String(activeOnly));
    }
    const response = await api.get(`/tenant/product-variants/product/${productId}?${params.toString()}`);
    return response.data;
  },

  createProductVariant: async (data: any): Promise<ProductVariantResponse> => {
    const response = await api.post('/tenant/product-variants', data);
    return response.data;
  },

  updateProductVariant: async (id: string, data: any): Promise<ProductVariantResponse> => {
    const response = await api.put(`/tenant/product-variants/${id}`, data);
    return response.data;
  },

  deleteProductVariant: async (id: string): Promise<void> => {
    await api.delete(`/tenant/product-variants/${id}`);
  },

  // Catalog Master (Families)
  getFamilies: async (): Promise<FamilyResponse[]> => {
    const response = await api.get('/tenant/families');
    return response.data;
  },

  createFamilyGroup: async (data: CreateFamilyGroupRequest): Promise<void> => {
    await api.post('/tenant/catalog/families', data);
  },

  addProductsToFamily: async (familyId: string, data: AddProductsToFamilyRequest): Promise<void> => {
    await api.post(`/tenant/catalog/families/${familyId}/products`, data);
  },

  // Catalog Master (Full Product)
  createFullProduct: async (data: CreateFullProductRequest): Promise<ProductResponse> => {
    const response = await api.post('/tenant/catalog/products', data);
    return response.data;
  },

  checkProductName: async (name: string, brandId: string): Promise<CatalogAvailabilityResponse> => {
    const response = await api.get('/tenant/catalog/check-product-name', { params: { name, brandId } });
    return response.data;
  },

  checkSku: async (sku: string): Promise<CatalogAvailabilityResponse> => {
    const response = await api.get('/tenant/catalog/check-sku', { params: { sku } });
    return response.data;
  },

  checkBarcode: async (barcode: string): Promise<CatalogAvailabilityResponse> => {
    const response = await api.get('/tenant/catalog/check-barcode', { params: { barcode } });
    return response.data;
  },

  // Scanner
  scanBarcode: async (barcode: string): Promise<ScannerProductResponse> => {
    const response = await api.get(`/tenant/scanner/${barcode}`);
    return response.data;
  },

  identifyVariant: async (term: string): Promise<ProductVariantIdentityResponse> => {
    const isUUID = term.length === 36 && term.includes('-');
    const params = new URLSearchParams();
    if (isUUID) {
      params.append('id', term);
    } else {
      params.append('barcode', term);
    }
    const response = await api.get(`/tenant/product-variants/identify?${params.toString()}`);
    return response.data;
  },

  // Stock Entries
  getStockEntries: async (
    variantId?: string,
    page = 0,
    size = 20,
    branchId?: string,
    sort?: string
  ): Promise<PageStockEntryResponse> => {
    const params = new URLSearchParams();
    params.append('page', String(page));
    params.append('size', String(size));
    if (variantId && variantId.trim()) {
      params.append('variantId', variantId.trim());
    }
    if (branchId && branchId.trim()) {
      params.append('branchId', branchId.trim());
    }
    if (sort && sort.trim()) {
      params.append('sort', sort.trim());
    }
    const response = await api.get(`/tenant/stock/entries?${params.toString()}`);
    return response.data;
  },

  createStockEntry: async (data: CreateStockEntryRequest, branchId?: string): Promise<void> => {
    const headers: Record<string, string> = {};
    if (branchId) {
      headers['X-Branch-Context'] = branchId;
    }
    await api.post('/tenant/stock/entries', data, { headers });
  },

  valuateStockEntry: async (stockId: string, data: ValuateStockRequest): Promise<void> => {
    await api.patch(`/tenant/stock/entries/${stockId}/cost`, data);
  },

  getPendingCostEntries: async (page = 0, size = 10): Promise<PagePendingCostEntryResponse> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    const response = await api.get(`/tenant/stock/entries/pending-cost?${params.toString()}`);
    return response.data;
  },

  // Stock Adjustments
  getStockAdjustments: async (variantId: string | undefined, page = 0, size = 20): Promise<PageStockAdjustmentResponse> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (variantId) params.append('variantId', variantId);
    const response = await api.get(`/tenant/stock-adjustments?${params.toString()}`);
    return response.data;
  },

  getAdjustmentsByStockId: async (stockId: string, page = 0, size = 20): Promise<PageStockAdjustmentResponse> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    const response = await api.get(`/tenant/stock-adjustments/stock/${stockId}?${params.toString()}`);
    return response.data;
  },

  createManualAdjustment: async (data: CreateManualAdjustmentRequest): Promise<void> => {
    await api.post('/tenant/stock-adjustments', data);
  },

  // Sale Prices
  getPricesByBarcode: async (barcode: string): Promise<VariantWithPricesResponse> => {
    const response = await api.get(`/tenant/sale-prices/variant/barcode/${barcode}`);
    return response.data;
  },

  getSalePricesByVariant: async (variantId: string, page = 0, size = 20): Promise<PageSalePriceResponse> => {
    // Legacy endpoint if needed
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    const response = await api.get(`/tenant/sale-prices/variant/${variantId}?${params.toString()}`);
    return response.data;
  },

  getActiveSalePricesByVariant: async (variantId: string): Promise<SalePriceResponse[]> => {
    const response = await api.get(`/tenant/sale-prices/variant/${variantId}/active`);
    return response.data;
  },

  getSalePriceHistory: async (variantId: string, priceTypeId: string, page = 0, size = 5): Promise<PageSalePriceHistoryResponse> => {
    const params = new URLSearchParams({ priceTypeId, page: String(page), size: String(size) });
    const response = await api.get(`/tenant/sale-prices/variant/${variantId}?${params.toString()}`);
    return response.data;
  },

  getSalePriceTrend: async (variantId: string, priceTypeId: string, months = 6): Promise<SalePriceTrendResponse[]> => {
    const params = new URLSearchParams({ priceTypeId, months: String(months) });
    const response = await api.get(`/tenant/sale-prices/variant/${variantId}/trend?${params.toString()}`);
    return response.data;
  },

  getPriceTypes: async (): Promise<PriceTypeResponse[]> => {
    // Endpoints dynamic for price-types as requested by user
    const response = await api.get('/tenant/price-types');
    return response.data;
  },

  syncVariantPrices: async (variantId: string, data: SyncVariantPricesRequest): Promise<SalePriceResponse[]> => {
    const response = await api.put<SalePriceResponse[]>(`/tenant/sale-prices/variant/${variantId}`, data);
    return response.data;
  },

  changePrice: async (data: ChangePriceRequest): Promise<void> => {
    await api.post('/tenant/sale-prices', data);
  },

  // Inventories
  getInventories: async (page = 0, size = 20): Promise<PageInventoryResponse> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    const response = await api.get(`/tenant/inventories?${params.toString()}`);
    return response.data;
  },

  getInventoryById: async (id: string): Promise<InventoryResponse> => {
    const response = await api.get(`/tenant/inventories/${id}`);
    return response.data;
  },

  getMyInventoryTasks: async (page = 0, size = 20): Promise<PageInventoryResponse> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    const response = await api.get(`/tenant/inventories/my-tasks?${params.toString()}`);
    return response.data;
  },

  createInventory: async (data: CreateInventoryRequest): Promise<void> => {
    await api.post('/tenant/inventories', data);
  },

  saveInventoryDraft: async (id: string, data: SaveInventoryDraftRequest): Promise<void> => {
    await api.put(`/tenant/inventories/${id}/draft`, data);
  },

  approveInventory: async (id: string, data: ApproveInventoryRequest): Promise<void> => {
    await api.post(`/tenant/inventories/${id}/approve`, data);
  },

  // Bulk Upload & Enrichment
  uploadProductsBulk: async (file: File, config: BulkProductUploadRequest): Promise<BulkUploadSummaryResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    const configBlob = new Blob([JSON.stringify(config)], { type: 'application/json' });
    formData.append('config', configBlob);

    const response = await api.post('/tenant/catalog/bulk-upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  getPendingEnrichment: async (page = 0, size = 20): Promise<PageProductVariantEnrichmentResponse> => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    const response = await api.get(`/tenant/catalog/bulk-upload/pending-enrichment?${params.toString()}`);
    return response.data;
  },

  // Replenishment & Stock Reports
  getReplenishmentReport: async (params: {
    branchId: string;
    categoryId?: string;
    segmentId?: string;
    brandId?: string;
    search?: string;
    status?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PageReplenishmentReportResponse> => {
    const query = new URLSearchParams();
    query.append('branchId', params.branchId);
    if (params.categoryId) query.append('categoryId', params.categoryId);
    if (params.segmentId) query.append('segmentId', params.segmentId);
    if (params.brandId) query.append('brandId', params.brandId);
    if (params.search && params.search.trim()) query.append('search', params.search.trim());
    if (params.status && params.status.trim()) query.append('status', params.status.trim());
    if (params.page !== undefined) query.append('page', String(params.page));
    if (params.size !== undefined) query.append('size', String(params.size));
    if (params.sort && params.sort.trim()) query.append('sort', params.sort.trim());

    const response = await api.get(`/tenant/stock/replenishment-report?${query.toString()}`);
    return response.data;
  },

  getReplenishmentMetrics: async (params: {
    branchId: string;
    categoryId?: string;
    segmentId?: string;
    brandId?: string;
  }): Promise<ReplenishmentMetricsResponse> => {
    const query = new URLSearchParams();
    query.append('branchId', params.branchId);
    if (params.categoryId) query.append('categoryId', params.categoryId);
    if (params.segmentId) query.append('segmentId', params.segmentId);
    if (params.brandId) query.append('brandId', params.brandId);

    const response = await api.get(`/tenant/stock/replenishment-metrics?${query.toString()}`);
    return response.data;
  },

  updateBranchStockSettings: async (data: UpdateBranchVariantSettingsRequest): Promise<void> => {
    await api.put('/tenant/stock/branch-settings', data);
  },

  // Stock Valuation & Financial Inventory
  getValuationReport: async (params: {
    branchId?: string;
    categoryId?: string;
    segmentId?: string;
    brandId?: string;
    search?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PageValuationReportResponse> => {
    const query = new URLSearchParams();
    if (params.branchId && params.branchId.trim()) query.append('branchId', params.branchId.trim());
    if (params.categoryId && params.categoryId.trim()) query.append('categoryId', params.categoryId.trim());
    if (params.segmentId && params.segmentId.trim()) query.append('segmentId', params.segmentId.trim());
    if (params.brandId && params.brandId.trim()) query.append('brandId', params.brandId.trim());
    if (params.search && params.search.trim()) query.append('search', params.search.trim());
    if (params.page !== undefined) query.append('page', String(params.page));
    if (params.size !== undefined) query.append('size', String(params.size));
    if (params.sort && params.sort.trim()) query.append('sort', params.sort.trim());

    const response = await api.get(`/tenant/stock/valuation-report?${query.toString()}`);
    return response.data;
  },

  getValuationMetrics: async (params: {
    branchId?: string;
    categoryId?: string;
    segmentId?: string;
    brandId?: string;
  }): Promise<ValuationMetricsResponse> => {
    const query = new URLSearchParams();
    if (params.branchId && params.branchId.trim()) query.append('branchId', params.branchId.trim());
    if (params.categoryId && params.categoryId.trim()) query.append('categoryId', params.categoryId.trim());
    if (params.segmentId && params.segmentId.trim()) query.append('segmentId', params.segmentId.trim());
    if (params.brandId && params.brandId.trim()) query.append('brandId', params.brandId.trim());

    const response = await api.get(`/tenant/stock/valuation-metrics?${query.toString()}`);
    return response.data;
  },

  getValuationCharts: async (params: {
    branchId?: string;
    categoryId?: string;
    segmentId?: string;
    brandId?: string;
  }): Promise<ValuationChartsResponse> => {
    const query = new URLSearchParams();
    if (params.branchId && params.branchId.trim()) query.append('branchId', params.branchId.trim());
    if (params.categoryId && params.categoryId.trim()) query.append('categoryId', params.categoryId.trim());
    if (params.segmentId && params.segmentId.trim()) query.append('segmentId', params.segmentId.trim());
    if (params.brandId && params.brandId.trim()) query.append('brandId', params.brandId.trim());

    const response = await api.get(`/tenant/stock/valuation-charts?${query.toString()}`);
    return response.data;
  },

  // Demand Forecasting (BI)
  getDemandMetrics: async (params: {
    branchId?: string;
    daysHistory?: number;
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    segmentId?: string;
    brandId?: string;
  }): Promise<DemandMetricsResponse> => {
    const query = new URLSearchParams();
    if (params.branchId && params.branchId.trim()) query.append('branchId', params.branchId.trim());
    if (params.daysHistory !== undefined) query.append('daysHistory', String(params.daysHistory));
    if (params.startDate && params.startDate.trim()) query.append('startDate', params.startDate.trim());
    if (params.endDate && params.endDate.trim()) query.append('endDate', params.endDate.trim());
    if (params.categoryId && params.categoryId.trim()) query.append('categoryId', params.categoryId.trim());
    if (params.segmentId && params.segmentId.trim()) query.append('segmentId', params.segmentId.trim());
    if (params.brandId && params.brandId.trim()) query.append('brandId', params.brandId.trim());

    const response = await api.get(`/tenant/stock/demand/metrics?${query.toString()}`);
    return response.data;
  },

  getDemandCharts: async (params: {
    branchId?: string;
    daysHistory?: number;
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    segmentId?: string;
    brandId?: string;
  }): Promise<DemandChartsResponse> => {
    const query = new URLSearchParams();
    if (params.branchId && params.branchId.trim()) query.append('branchId', params.branchId.trim());
    if (params.daysHistory !== undefined) query.append('daysHistory', String(params.daysHistory));
    if (params.startDate && params.startDate.trim()) query.append('startDate', params.startDate.trim());
    if (params.endDate && params.endDate.trim()) query.append('endDate', params.endDate.trim());
    if (params.categoryId && params.categoryId.trim()) query.append('categoryId', params.categoryId.trim());
    if (params.segmentId && params.segmentId.trim()) query.append('segmentId', params.segmentId.trim());
    if (params.brandId && params.brandId.trim()) query.append('brandId', params.brandId.trim());

    const response = await api.get(`/tenant/stock/demand/charts?${query.toString()}`);
    return response.data;
  },

  getDemandReport: async (params: {
    branchId?: string;
    categoryId?: string;
    segmentId?: string;
    brandId?: string;
    daysHistory?: number;
    startDate?: string;
    endDate?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PageDemandReportResponse> => {
    const query = new URLSearchParams();
    if (params.branchId && params.branchId.trim()) query.append('branchId', params.branchId.trim());
    if (params.categoryId && params.categoryId.trim()) query.append('categoryId', params.categoryId.trim());
    if (params.segmentId && params.segmentId.trim()) query.append('segmentId', params.segmentId.trim());
    if (params.brandId && params.brandId.trim()) query.append('brandId', params.brandId.trim());
    if (params.daysHistory !== undefined) query.append('daysHistory', String(params.daysHistory));
    if (params.startDate && params.startDate.trim()) query.append('startDate', params.startDate.trim());
    if (params.endDate && params.endDate.trim()) query.append('endDate', params.endDate.trim());
    if (params.page !== undefined) query.append('page', String(params.page));
    if (params.size !== undefined) query.append('size', String(params.size));
    if (params.sort && params.sort.trim()) query.append('sort', params.sort.trim());

    const response = await api.get(`/tenant/stock/demand/report?${query.toString()}`);
    return response.data;
  },

  // Quick Stock Transfers
  getTransferBranches: async (): Promise<StockTransferBranchResponse[]> => {
    const response = await api.get<StockTransferBranchResponse[]>('/tenant/stock-transfers/branches');
    return response.data;
  },

  createQuickTransfer: async (
    request: CreateStockTransferRequest,
    originBranchId?: string
  ): Promise<void> => {
    const headers: Record<string, string> = {};
    if (originBranchId) {
      headers['X-Branch-Context'] = originBranchId;
    }
    await api.post('/tenant/stock-transfers', request, { headers });
  }
};
