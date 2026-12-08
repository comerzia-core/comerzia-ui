import api from '../../../lib/axios';
import type { SelectOption } from '../../../types/dictionary';
import type { HwPrintJobResponse } from '../types/hardware';
import type {
  RollSize,
  SaveRollSizeRequest,
  LabelContent,
  LabelPreview,
  PreviewLabelRequest,
  LabelPage,
  LabelPrintOptions,
  CustomLabelContext,
  CustomLabelPreview,
  PreviewCustomLabelRequest,
  PrintCustomLabelRequest,
} from '../types/labels';

const base = '/tenant/hardware';

export const labelService = {
  getRoll: async (id: string, signal?: AbortSignal): Promise<RollSize> =>
    (await api.get<RollSize>(`${base}/roll-sizes/${id}`, { signal })).data,
  getRolls: async (search: string, page: number, size: number): Promise<LabelPage<RollSize>> =>
    (await api.get<LabelPage<RollSize>>(`${base}/roll-sizes`, { params: { search, page, size, sort: 'widthMm,asc' } })).data,
  saveRoll: async (id: string | null, request: SaveRollSizeRequest): Promise<RollSize> =>
    (id ? await api.put<RollSize>(`${base}/roll-sizes/${id}`, request) : await api.post<RollSize>(`${base}/roll-sizes`, request)).data,
  deleteRoll: async (id: string): Promise<void> => { await api.delete(`${base}/roll-sizes/${id}`); },
  content: async (variantId: string, signal?: AbortSignal): Promise<LabelContent> =>
    (await api.get<LabelContent>(`${base}/product-labels/content/${variantId}`, { signal })).data,
  options: async (variantId: string, rollSizeId: string, signal?: AbortSignal): Promise<LabelPrintOptions> =>
    (await api.get<LabelPrintOptions>(`${base}/product-labels/options`, { params: { variantId, rollSizeId }, signal })).data,
  preview: async (request: PreviewLabelRequest, signal?: AbortSignal): Promise<LabelPreview> =>
    (await api.post<LabelPreview>(`${base}/product-labels/preview`, request, { signal })).data,
  print: async (previewId: string, deviceId: string, quantity: number): Promise<HwPrintJobResponse> =>
    (await api.post<HwPrintJobResponse>(`${base}/product-labels/print`, { previewId, deviceId, quantity })).data,
  customContext: async (deviceId: string, signal?: AbortSignal): Promise<CustomLabelContext> =>
    (await api.get<CustomLabelContext>(`${base}/product-labels/custom-context/${deviceId}`, { signal })).data,
  customPreview: async (request: PreviewCustomLabelRequest, signal?: AbortSignal): Promise<CustomLabelPreview> =>
    (await api.post<CustomLabelPreview>(`${base}/product-labels/custom-preview`, request, { signal })).data,
  customPrint: async (request: PrintCustomLabelRequest): Promise<HwPrintJobResponse> =>
    (await api.post<HwPrintJobResponse>(`${base}/product-labels/custom-print`, request)).data,
  lookup: async (key: string, productId?: string): Promise<SelectOption[]> => {
    const options: SelectOption[] = [];
    let page = 0;
    let totalPages = 1;
    do {
      const { data } = await api.get<LabelPage<SelectOption>>(`${base}/product-labels/lookups/${key}`, {
        params: { productId, page, size: 100, sort: 'name,asc' },
      });
      options.push(...data.content);
      totalPages = data.totalPages;
      page++;
    } while (page < totalPages);
    return options;
  },
};

export const getLabelError = (error: unknown, fallback: string): string => {
  const response = error as { response?: { data?: { message?: string } } };
  return response?.response?.data?.message || (error instanceof Error ? error.message : fallback);
};
