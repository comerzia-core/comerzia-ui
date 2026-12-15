// Interfaces y Tipos del Módulo de Ventas (Sales)

export interface ActivePriceResponse {
  id: string;
  salePrice: number;
  discountPrice?: number | null;
  priceTypeId: string;
  priceTypeName: string;
  equivalenceFactor: number;
}

export interface SalesProductResponse {
  status: boolean;
  variantId: string;
  sku: string;
  name: string;
  nameVariant: string;
  availableStock: number | null;
  stockTracked?: boolean;
  activePrices: ActivePriceResponse[];
  imageUrl?: string | null;
}

export interface SalesCatalogSuggestionResponse {
  status: boolean;
  variantId: string;
  label: string;
  barCode?: string;
  imageUrl?: string;
  description?: string;
}

export interface SalesCatalogItem {
  productVariantId: string;
  productName: string;
  variantName: string;
  sku: string;
  barCode?: string;
  stock: number | null;
  stockTracked?: boolean;
  priceTypeId: string;
  priceTypeName: string;
  salePrice: number;
  discountPrice?: number | null;
  equivalenceFactor: number;
  activePrices: ActivePriceResponse[];
  imageUrl?: string | null;
}

export interface SaleDetailRequest {
  productVariantId: string;
  priceTypeId: string;
  receiptQuantity: number;
  lineTotalDiscount: number;
}

export interface CreateSaleRequest {
  branchId?: string | null;
  expectedTotalAmount: number;
  details: SaleDetailRequest[];
  customerId?: string;
  notes?: string;
}

export interface DirectCheckoutRequest {
  branchId?: string | null;
  customerId?: string | null;
  shiftId: string;
  expectedTotalAmount: number;
  details: SaleDetailRequest[];
  payments: { paymentType: number; amount: number }[];
}

export interface UpdateSaleRequest {
  expectedTotalAmount: number;
  details: SaleDetailRequest[];
  customerId?: string;
  notes?: string;
}

export interface SaleDetailResponse {
  id: string; // ID Ofuscado del detalle
  productVariantId: string; // ID Ofuscado de la variante
  productName: string;
  variantName?: string;

  // Receipt Context
  measureUnitName?: string;
  equivalenceFactor?: number;
  receiptQuantity?: number;
  receiptUnitPrice?: number;
  receiptSuggestedUnitPrice?: number;
  priceTypeId?: string;

  // Physical & Return Context
  physicalQuantity?: number;
  returnedQuantity?: number;
  physicalUnitFinalPrice?: number;

  // Totals
  lineTotalSuggested?: number;
  lineTotalDiscount?: number;
  lineTotalFinal?: number;
  imageUrl?: string | null;
}

export interface SalePaymentResponse {
  id: string;
  paymentType: number;
  amount?: number;
  amountPaid?: number;
  changeAmount?: number;
  date?: string;
  createdAt?: string;
  employeeUsername?: string;
}

export interface CustomerProfileResponse {
  id: string;
  customerType: number;
  firstName: string;
  lastName?: string;
  paternalSurname?: string;
  maternalSurname?: string;
  businessName?: string;
  fullName?: string;
  documentType: number;
  documentNumber: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaleResponse {
  id: string;
  saleNumber: string;
  status?: number | { code: number; label: string };
  saleStatus?: number | { code: number; label: string };
  date: string;
  totalAmount: number;
  subtotalAmount: number;
  discountAmount?: number;
  discountedAmount: number;
  sellerUsername?: string;
  sellerFullName?: string;
  employeeName?: string;
  branchName?: string;
  branchId?: string;
  customerId?: string;
  customerName?: string;
  customerDocumentNumber?: string;
  customer?: CustomerProfileResponse;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
  details?: SaleDetailResponse[];
  payments?: SalePaymentResponse[];
}

export interface PageSaleResponse {
  content: SaleResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first?: boolean;
  last?: boolean;
  empty?: boolean;
}

export interface SellerResponse {
  id: string;
  username: string;
  fullName: string;
}

export interface ReturnDetailItemRequest {
  saleDetailId: string;
  quantityToReturn?: number;
  returnQuantity?: number;
  reason?: string;
}

export interface CreateReturnRequest {
  expectedRefundAmount?: number;
  saleId?: string;
  shiftId?: string;
  targetShiftId: string;
  reason: string;
  returnPaymentType?: number;
  notes?: string;
  details?: ReturnDetailItemRequest[];
  returnDetails?: ReturnDetailItemRequest[];
}

export interface ReturnContextResponse {
  availableShifts: import('../../pos/types/pos').ShiftSummaryResponse[];
}

export interface ReturnQuoteResponse {
  details: Array<{ saleDetailId: string; quantityToReturn: number; subtotalRefund: number; discountRefund: number; totalRefund: number }>;
  subtotalRefund: number;
  discountRefund: number;
  totalRefund: number;
}

export interface ReturnDetailResponse {
  id: string;
  saleDetailId: string;
  productName: string;
  variantName?: string;
  returnQuantity: number;
  refundAmount: number;
  reason?: string;
}

export interface ReturnResponse {
  id: string;
  returnNumber: string;
  saleId: string;
  saleNumber: string;
  totalRefundAmount: number;
  reason?: string;
  createdAt: string;
  details: ReturnDetailResponse[];
}

export interface PaymentRequest {
  paymentType: number;
  amount?: number;
  amountPaid?: number;
  notes?: string;
}

export interface ProcessPaymentRequest {
  shiftId: string;
  payments: PaymentRequest[];
}

export interface CreateCustomerRequest {
  customerType: number;
  firstName: string;
  lastName?: string;
  paternalSurname?: string;
  maternalSurname?: string;
  businessName?: string;
  documentType?: number;
  documentNumber?: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
}

export interface UpdateCustomerRequest {
  customerType: number;
  firstName: string;
  lastName?: string;
  paternalSurname?: string;
  maternalSurname?: string;
  businessName?: string;
  documentType?: number;
  documentNumber?: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
}

export interface PageCustomerProfileResponse {
  content: CustomerProfileResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first?: boolean;
  last?: boolean;
  empty?: boolean;
}

export interface SaleBranchResponse {
  id: string;
  name: string;
  isCurrent: boolean;
}

