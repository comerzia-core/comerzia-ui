import { useQuery } from '@tanstack/react-query';
import { countryService } from '../services/countryService';

export function useCountries(enabled = true) {
  return useQuery({ queryKey: ['regional-countries'], queryFn: ({ signal }) => countryService.list(signal),
    enabled, staleTime: 60_000 });
}
