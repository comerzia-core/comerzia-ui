// src/features/organization/types/company.ts

export interface TenantSubscriptionResponse {
  planTypeCode?: number;
  planName: string;
  statusName: string;
  validUntil: string; // ISO String en UTC
  maxBranches: number;
  maxUsers: number;
  maxProducts: number;
}

export interface TenantCompanyProfileResponse {
  legalName: string;
  commercialName: string;
  slug: string;
  taxId: string;
  
  locale: string;
  // Settings
  companyLogoUrl: string | null;
  currencyCode: string;
  timezone: string;
  countryCode: string;
  phoneNumber?: string | null;
  ticketLogoUrl: string | null;
  companyQrUrl: string | null;
  taxName: string;
  taxPercentage: number;
  ticketFooterText: string;
  defaultMinStock?: number | null;
  defaultIdealStock?: number | null;
  saleCustomerRegistrationEnabled?: boolean;
  receiptPrintingEnabled?: boolean;
  inventoryTrackingEnabled?: boolean;
  inventoryTrackingAllowedByPlan?: boolean;

  // Subscription
  currentSubscription: TenantSubscriptionResponse;
}

export interface UpdateCompanySettingsRequest {
  companyLogoUrl: string | null;
  ticketLogoUrl: string | null;
  companyQrUrl: string | null;
  currencyCode: string;
  timezone: string;
  countryCode: string;
  phoneNumber?: string | null;
  taxName: string;
  taxPercentage: number;
  ticketFooterText: string;
  defaultMinStock?: number | null;
  defaultIdealStock?: number | null;
  saleCustomerRegistrationEnabled?: boolean;
  receiptPrintingEnabled?: boolean;
  inventoryTrackingEnabled?: boolean;
}