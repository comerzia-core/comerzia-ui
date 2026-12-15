import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { usePlatformPage, usePlatformAction } from './usePlatformData';
import { platformService } from '../services/platformService';
import { useDebounce } from '../../../hooks/useDebounce';
import type { Country } from '../../generic/types/country';
const empty: Country = { code: '', name: '', callingCode: '', currencyCode: '', locale: 'es', defaultTimezone: '', timezones: [], publicRegistrationEnabled: false, minNationalLength: 8, maxNationalLength: 8 };
export function useCountryAdministration() {
  const [search, setSearch] = useState('');
  const query = usePlatformPage<Country>('/saas/countries', { query: useDebounce(search, 300) });
  const [form, setForm] = useState<Country | null>(null); const [creating, setCreating] = useState(false);
  const [timezoneText, setTimezoneText] = useState(''); const [error, setError] = useState('');
  const client = useQueryClient();
  const save = usePlatformAction(async () => {
    if (!form) return;
    const request = { ...form, timezones: [...new Set(timezoneText.split(',').map(item => item.trim()).filter(Boolean))] };
    if (creating) await platformService.post('/saas/countries', request);
    else await platformService.put('/saas/countries/' + encodeURIComponent(form.code), request);
    await client.invalidateQueries({ queryKey: ['regional-countries'] });
  });
  const open = (country?: Country) => { setCreating(!country); setForm(country ?? { ...empty }); setTimezoneText(country?.timezones.join(', ') ?? ''); setError(''); };
  const submit = () => {
    if (!form?.code || !form.name.trim() || !form.defaultTimezone || !timezoneText.split(',').map(v => v.trim()).includes(form.defaultTimezone)) {
      setError('Completa los datos e incluye la zona predeterminada en las zonas disponibles.'); return;
    }
    save.mutate(undefined, { onSuccess: () => setForm(null) });
  };
  return { search, setSearch, query, form, setForm, creating, timezoneText, setTimezoneText, error, save, open, submit };
}
