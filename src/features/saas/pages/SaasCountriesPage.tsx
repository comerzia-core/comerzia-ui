import { Globe, Pencil } from 'lucide-react';
import { ComerziaInput } from '../../../components/ui/ComerziaInput';
import { ComerziaModal } from '../../../components/ui/ComerziaModal';
import { ComerziaSwitch } from '../../../components/ui/ComerziaSwitch';
import { ComerziaResponsiveTable } from '../../../components/ui/ComerziaResponsiveTable';
import { ComerziaContextMenu, ContextMenuItem } from '../../../components/ui/ComerziaContextMenu';
import { BtnCreate, BtnSave } from '../../../components/ui/CrudButtons';
import { usePermission } from '../../../hooks/usePermission';
import { useSaasContextMenu } from '../hooks/useSaasContextMenu';
import { useCountryAdministration } from '../hooks/useCountryAdministration';
import type { Country } from '../../generic/types/country';
export function SaasCountriesPage() {
  const state = useCountryAdministration(); const context = useSaasContextMenu<Country & { id: string }>(); const { can } = usePermission();
  const manage = can('GEN_COUNTRIES_MANAGE'); const form = state.form;
  const text = (key: 'code' | 'name' | 'callingCode' | 'currencyCode' | 'locale' | 'defaultTimezone', label: string, maxLength: number) =>
    <ComerziaInput label={label} aria-label={label} maxLength={maxLength} value={form?.[key] ?? ''} isRequired
      disabled={state.save.isPending || (key === 'code' && !state.creating)} onChange={event => state.setForm(current => current && ({ ...current, [key]: ['code', 'currencyCode'].includes(key) ? event.target.value.toUpperCase() : event.target.value }))} />;
  return <div className="space-y-6">
    <header className="flex flex-wrap justify-between gap-4"><div><h1 className="text-2xl font-bold flex gap-2"><Globe />Países</h1>
      <p className="text-sm text-base-content/70">Configuración regional compartida. Cerrar el registro público conserva las empresas existentes.</p></div>
      {manage && <BtnCreate label="Nuevo país" onClick={() => state.open()} />}</header>
    <div className="card bg-base-100 p-4 rounded-2xl border border-base-200"><ComerziaInput aria-label="Buscar país" placeholder="Buscar país" value={state.search} onChange={event => { state.setSearch(event.target.value); state.query.pagination.onPageChange(0); }} /></div>
    {state.query.isError && <p role="alert" className="text-error">No se pudieron cargar los países.</p>}
    <ComerziaResponsiveTable data={(state.query.data?.content ?? []).map(country => ({ ...country, id: country.code }))} isLoading={state.query.isPending} pagination={state.query.pagination} onActions={context.open}
      columns={[{ header: 'País', accessorKey: 'name' }, { header: 'Moneda', accessorKey: 'currencyCode' }, { header: 'Prefijo', render: row => '+' + row.callingCode }, { header: 'Registro público', render: row => row.publicRegistrationEnabled ? 'Habilitado' : 'Cerrado' }]} />
    <ComerziaContextMenu {...context.menu} onClose={context.close}>{manage && <ContextMenuItem icon={Pencil} label="Editar país" onClick={() => { if (context.menu.item) state.open(context.menu.item); context.close(); }} />}</ComerziaContextMenu>
    <ComerziaModal isOpen={!!form} onClose={() => { if (!state.save.isPending) state.setForm(null); }} title={state.creating ? 'Nuevo país' : 'Editar país'}
      actions={<BtnSave isLoading={state.save.isPending} onClick={state.submit} />}>
      <fieldset disabled={state.save.isPending} className="grid sm:grid-cols-2 gap-3">
        {text('code', 'Código de país ISO', 2)}{text('name', 'Nombre del país', 80)}{text('callingCode', 'Prefijo internacional sin +', 3)}{text('currencyCode', 'Moneda ISO', 3)}
        {text('locale', 'Formato regional', 35)}{text('defaultTimezone', 'Zona horaria predeterminada', 80)}
        <div className="sm:col-span-2"><ComerziaInput label="Zonas horarias disponibles" value={state.timezoneText} maxLength={4000} helperText="Identificadores IANA separados por comas, por ejemplo America/La_Paz." onChange={event => state.setTimezoneText(event.target.value)} /></div>
        <ComerziaInput type="number" label="Mínimo de dígitos nacionales" min={4} max={14} value={form?.minNationalLength ?? 8} onChange={event => state.setForm(current => current && ({ ...current, minNationalLength: Number(event.target.value) }))} />
        <ComerziaInput type="number" label="Máximo de dígitos nacionales" min={4} max={14} value={form?.maxNationalLength ?? 8} onChange={event => state.setForm(current => current && ({ ...current, maxNationalLength: Number(event.target.value) }))} />
        <label className="flex items-center gap-3 sm:col-span-2"><ComerziaSwitch checked={form?.publicRegistrationEnabled ?? false} onChange={() => state.setForm(current => current && ({ ...current, publicRegistrationEnabled: !current.publicRegistrationEnabled }))} />Disponible para registro público</label>
        <p className="text-xs text-base-content/70 sm:col-span-2">Las altas manuales pueden usar todos los países. Antes de abrir un país, confirma soporte comercial, teléfonos y cobros. El idioma de la aplicación sigue siendo español.</p>
        {state.error && <p role="alert" className="text-error sm:col-span-2">{state.error}</p>}
      </fieldset>
    </ComerziaModal>
  </div>;
}
