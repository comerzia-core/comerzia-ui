export interface RollSize {
  id: string;
  name: string;
  widthMm: number;
  heightMm: number;
  gapMm: number;
  columns: number;
  columnGapMm: number;
  active: boolean;
}

export type SaveRollSizeRequest = Omit<RollSize, 'id'>;

export interface LabelContent {
  variantId: string;
  productName: string;
  variantName: string;
  barcode: string;
  logoAvailable: boolean;
  priceAvailable: boolean;
  price: number | null;
  priceMessage: string | null;
}

export interface PreviewLabelRequest {
  variantId: string;
  rollSizeId: string;
  includeLogo: boolean;
  includePrice: boolean;
  includeName: boolean;
}

export interface LabelPrintOptions {
  codeFormat: string;
  codeFormatLabel: string;
  logoAllowed: boolean;
  priceAllowed: boolean;
  nameAllowed: boolean;
  message: string | null;
  numbersVisible: boolean;
  codeModuleDots: number;
}

export interface LabelPreview {
  previewId: string;
  imageDataUrl: string;
  widthMm: number;
  heightMm: number;
  gapMm: number;
  columns: number;
  columnGapMm: number;
  totalWidthMm: number;
  rotation: number;
  displayName: string;
  expiresAt: string;
}

export interface CustomLabelContext {
  deviceId: string;
  logoAvailable: boolean;
  rollCalibrated: boolean;
  rollMessage: string | null;
  rollSizeId: string | null;
  rollName: string | null;
  widthMm: number | null;
  heightMm: number | null;
  gapMm: number | null;
  columns: number | null;
  columnGapMm: number | null;
  totalWidthMm: number | null;
}

export interface PreviewCustomLabelRequest {
  deviceId: string;
  productName: string;
  barcode: string;
  price: number | null;
  includeLogo: boolean;
  includePrice: boolean;
  includeName: boolean;
  includeBarcode: boolean;
}

export interface PrintCustomLabelRequest extends PreviewCustomLabelRequest {
  quantity: number;
  fingerprint: string;
}

export interface CustomLabelPreview {
  imageDataUrl: string;
  fingerprint: string;
  displayName: string;
  logoAvailable: boolean;
  logoAllowed: boolean;
  priceAllowed: boolean;
  nameAllowed: boolean;
  effectiveIncludeLogo: boolean;
  effectiveIncludePrice: boolean;
  effectiveIncludeName: boolean;
  effectiveIncludeBarcode: boolean;
  codeFormat: string | null;
  codeFormatLabel: string | null;
  numbersVisible: boolean | null;
  codeModuleDots: number | null;
  layoutMessage: string | null;
  widthMm: number;
  heightMm: number;
  gapMm: number;
  rotation: number;
  columns: number;
  columnGapMm: number;
  totalWidthMm: number;
}

export interface LabelPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
