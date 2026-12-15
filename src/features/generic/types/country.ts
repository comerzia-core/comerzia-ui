export interface Country {
  code: string; name: string; callingCode: string; currencyCode: string; locale: string;
  defaultTimezone: string; timezones: string[]; publicRegistrationEnabled: boolean;
  minNationalLength: number; maxNationalLength: number;
}
