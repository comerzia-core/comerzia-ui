import api from '../../../lib/axios';
import type { Country } from '../types/country';

export const countryService = {
  async list(signal?: AbortSignal): Promise<Country[]> {
    return (await api.get<Country[]>('/generic/countries', { signal })).data;
  },
};
