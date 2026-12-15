import { ComerziaIconSelect } from '../../../components/ui/ComerziaIconSelect';
import { CountryFlag } from './CountryFlag';
import { ComerziaInput } from '../../../components/ui/ComerziaInput';
import { ComerziaSelect } from '../../../components/ui/ComerziaSelect';
import type { Country } from '../types/country';
interface Props {
  countries: Country[]; countryCode: string; timezone: string;
  onChange: (countryCode: string, timezone: string) => void;
  disabled?: boolean; locked?: boolean; error?: string; withFlags?: boolean;
}
export function CompanyRegionFields({ countries, countryCode, timezone, onChange, disabled, locked, error, withFlags = false }: Props) {
  const country = countries.find(item => item.code === countryCode);
  return <>
    {countries.length === 1 || locked
      ? <ComerziaInput label="País" value={country?.name ?? countryCode} icon={withFlags && country ? <CountryFlag code={country.code} /> : undefined} disabled />
      : withFlags ? <ComerziaIconSelect label="País" value={countryCode} disabled={disabled} isRequired error={error}
          options={countries.map(item => ({ value: item.code, label: item.name, icon: <CountryFlag code={item.code} /> }))}
          onChange={code => { const next = countries.find(item => item.code === code); onChange(code, next?.defaultTimezone ?? ''); }} />
      : <ComerziaSelect label="País" aria-label="País" value={countryCode} options={countries.map(item => ({ value: item.code, label: item.name }))}
          enableDefaultOption isRequired disabled={disabled} onChange={event => {
            const next = countries.find(item => item.code === event.target.value);
            onChange(event.target.value, next?.defaultTimezone ?? '');
          }} />}
    {country && country.timezones.length > 1 && !locked
      ? <ComerziaSelect label="Zona horaria" aria-label="Zona horaria" value={timezone} isRequired disabled={disabled}
          options={country.timezones.map(zone => ({ value: zone, label: zone }))} onChange={event => onChange(countryCode, event.target.value)} />
      : <ComerziaInput label="Zona horaria" value={timezone || country?.defaultTimezone || ''} disabled />}
    {country && <p className="text-xs text-base-content/70 col-span-full">Moneda operativa: {country.currencyCode} · Prefijo telefónico: +{country.callingCode}</p>}
    {error && (!withFlags || countries.length === 1 || locked) && <p role="alert" className="text-error text-sm col-span-full">{error}</p>}
  </>;
}
