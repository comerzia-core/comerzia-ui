import { ComerziaInput } from '../../../components/ui/ComerziaInput';
import { ComerziaSelect } from '../../../components/ui/ComerziaSelect';
import type { Country } from '../types/country';
interface Props {
  countries: Country[]; countryCode: string; timezone: string;
  onChange: (countryCode: string, timezone: string) => void;
  disabled?: boolean; locked?: boolean; error?: string;
}
export function CompanyRegionFields({ countries, countryCode, timezone, onChange, disabled, locked, error }: Props) {
  const country = countries.find(item => item.code === countryCode);
  return <>
    {countries.length === 1 || locked
      ? <ComerziaInput label="País" value={country?.name ?? countryCode} disabled />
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
    {error && <p role="alert" className="text-error text-sm col-span-full">{error}</p>}
  </>;
}
