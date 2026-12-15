import { CompanyRegionFields } from '../../generic/components/CompanyRegionFields';
import { useCountries } from '../../generic/hooks/useCountries';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CreditCard, Lock, Settings, Sparkles } from 'lucide-react';
import { formatDateForUser } from '../../../utils/date';
import { getCardImageUrl } from '../../../utils/image';
import { ComerziaSwitch } from '../../../components/ui/ComerziaSwitch';
import { ComerziaInput } from '../../../components/ui/ComerziaInput';
import { ComerziaModal } from '../../../components/ui/ComerziaModal';
import { ComerziaSingleImageUploader } from '../../../components/ui/ComerziaSingleImageUploader';
import { BtnSave } from '../../../components/ui/CrudButtons';
import { ComerziaButton } from '../../../components/ui/ComerziaButton';
import { useCompanyProfileSettings } from '../hooks/useCompanyProfileSettings';
import { PriceTypeSettingsPanel } from '../components/PriceTypeSettingsPanel';
import { useAuthStore } from '../../../stores/useAuthStore';

export const CompanyProfilePage = () => {
  const countries = useCountries();
  const canReadPrices = useAuthStore(state => state.hasPermission('ORG_SETTINGS_READ') || state.hasPermission('ORG_SETTINGS_MANAGE'));
  const { profileData, isLoading, isSaving, companyLogo, setCompanyLogo, ticketLogo, setTicketLogo,
    companyQr, setCompanyQr, shakeKey, errors, formData, setFormData, handleChange, validateForm, handleSaveSettings,
    tab, setTab, canManageSettings } = useCompanyProfileSettings();
  const [pendingInventoryToggle, setPendingInventoryToggle] = useState<boolean | null>(null);
  const inventoryTrackingAllowedByPlan = profileData?.inventoryTrackingAllowedByPlan ?? true;
  const savedInventoryTrackingEnabled = inventoryTrackingAllowedByPlan && (profileData?.inventoryTrackingEnabled ?? true);
  const inventoryTrackingEnabled = inventoryTrackingAllowedByPlan && (formData.inventoryTrackingEnabled ?? true);

  const handleSaveClick = () => {
    if (!canManageSettings || isSaving || !validateForm()) return;
    if (inventoryTrackingAllowedByPlan && inventoryTrackingEnabled !== savedInventoryTrackingEnabled) {
      setPendingInventoryToggle(inventoryTrackingEnabled);
      return;
    }
    void handleSaveSettings();
  };

  const handleConfirmInventoryChange = () => {
    setPendingInventoryToggle(null);
    void handleSaveSettings();
  };

  if (isLoading || !profileData) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <span className="loading loading-spinner text-primary loading-lg"></span>
      </div>
    );
  }

  const { currentSubscription } = profileData;

  return (
    <div className="space-y-6 animate-fade-in">

      {/* TÍTULO PRINCIPAL */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-base-content flex items-center gap-2">
            <Building2 className="w-6 h-6 text-primary" />
            Perfil de la Empresa
          </h1>
          <p className="text-base-content/70 text-sm mt-1">
            Visualiza tu información y administra la configuración de operación
          </p>
        </div>
      </div>

      <div role="tablist" aria-label="Configuración de empresa" className="flex gap-2 overflow-x-auto">
        <ComerziaButton role="tab" aria-selected={tab === 'general'} aria-controls="company-general" label="Información general" variant={tab === 'general' ? 'primary' : 'ghost'} onClick={() => setTab('general')} />
        <ComerziaButton role="tab" aria-selected={tab === 'business'} aria-controls="company-business" label="Configuración empresarial" variant={tab === 'business' ? 'primary' : 'ghost'} onClick={() => setTab('business')} />
        {canReadPrices && <ComerziaButton role="tab" aria-selected={tab === 'prices'} aria-controls="company-prices" label="Configuración de precios" variant={tab === 'prices' ? 'primary' : 'ghost'} onClick={() => setTab('prices')} />}
      </div>
      <div role="tabpanel" id={'company-' + tab} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {tab === 'prices' ? <PriceTypeSettingsPanel /> : <>

        {/* COLUMNA IZQUIERDA: Info General y Suscripción (Solo Lectura) */}
        {tab === 'general' && <div className="lg:col-span-1 space-y-6">

          {/* TARJETA INFO BÁSICA */}
          <div className="card bg-base-100 shadow-sm border border-base-200">
            <div className="card-body p-6">
              <h2 className="card-title text-lg mb-4 text-base-content/80">Identidad Empresarial</h2>

              <div className="flex items-center gap-4 mb-4">
                <div className="avatar">
                  <div className="w-16 h-16 rounded-xl border border-base-300 bg-base-200 flex items-center justify-center">
                    {profileData.companyLogoUrl ? (
                      <img src={getCardImageUrl(profileData.companyLogoUrl)} alt="Logo" className="object-cover" />
                    ) : (
                      <span className="text-xl font-bold text-base-content/40">
                        {(profileData.legalName || profileData.commercialName || '').substring(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="font-bold text-lg leading-tight">{profileData.commercialName}</p>
                  <p className="text-sm text-base-content/60">NIT: {profileData.taxId}</p>
                </div>
              </div>

              <div className="space-y-4 border-t border-base-200 pt-4">
                <div>
                  <span className="text-xs font-semibold text-base-content/50 uppercase">Razón Social</span>
                  <p className="font-medium text-sm">{profileData.legalName}</p>
                </div>

              </div>
            </div>
          </div>

          {/* TARJETA SUSCRIPCIÓN (Oculta para planes Perpetuos - 705) */}
          {currentSubscription && currentSubscription.planTypeCode !== 705 && (
            <div className="card bg-base-100 shadow-xs border border-base-200">
              <div className="card-body p-6">
                <h2 className="card-title text-lg mb-4 text-primary flex items-center gap-2 font-bold">
                  <CreditCard className="w-5 h-5 text-primary" /> Tu Suscripción
                </h2>

                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b border-base-200 pb-2">
                    <span className="text-sm font-medium text-base-content/70">Plan</span>
                    <span className="badge badge-primary font-bold">{currentSubscription.planName}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-base-200 pb-2">
                    <span className="text-sm font-medium text-base-content/70">Estado</span>
                    <span className="font-bold text-success text-sm">{currentSubscription.statusName}</span>
                  </div>

                  <div className="flex justify-between items-center border-b border-base-200 pb-2">
                    <span className="text-sm font-medium text-base-content/70">Válido hasta</span>
                    <span className="text-sm font-semibold text-base-content">
                      {formatDateForUser(currentSubscription.validUntil)}
                    </span>
                  </div>

                  <div className="pt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="bg-base-200/50 rounded-xl p-2.5 border border-base-200">
                      <p className="text-[10px] uppercase font-bold text-base-content/50 mb-1">Sucursales</p>
                      <p className="font-black text-lg text-base-content">{currentSubscription.maxBranches}</p>
                    </div>
                    <div className="bg-base-200/50 rounded-xl p-2.5 border border-base-200">
                      <p className="text-[10px] uppercase font-bold text-base-content/50 mb-1">Usuarios</p>
                      <p className="font-black text-lg text-base-content">{currentSubscription.maxUsers}</p>
                    </div>
                    <div className="bg-base-200/50 rounded-xl p-2.5 border border-base-200">
                      <p className="text-[10px] uppercase font-bold text-base-content/50 mb-1">Productos</p>
                      <p className="font-black text-lg text-base-content">{currentSubscription.maxProducts}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>}

        {/* COLUMNA DERECHA: Formulario de Configuración (Settings) */}
        <div className={tab === 'general' ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <div className="card bg-base-100 shadow-sm border border-base-200 h-full">
            <div className="card-body p-6">
              <div className="flex gap-2 items-center mb-6">
                <Settings className="w-5 h-5 text-base-content/50" />
                <h2 className="card-title text-lg m-0">{tab === 'general' ? 'Datos e identidad' : 'Configuración empresarial'}</h2>
              </div>

              <fieldset disabled={!canManageSettings || isSaving} className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 mb-6">

                {tab === 'general' && <>
                <CompanyRegionFields countries={countries.data ?? []} countryCode={formData.countryCode} timezone={formData.timezone} locked
                  onChange={() => {}} />
                <p className="text-xs text-base-content/70 md:col-span-2">Para cambiar el país, la moneda o la zona horaria de una empresa existente, solicita una revisión a soporte.</p>
                <ComerziaInput label="Teléfono administrativo" name="phoneNumber" inputMode="tel" maxLength={14} value={formData.phoneNumber ?? ''} onChange={handleChange}
                  helperText="Contacto de Comerzia con tu empresa. Escribe el número nacional. Puede ser el mismo que tu WhatsApp público." />
                <ComerziaInput
                  label="Moneda Principal (ISO)"
                  name="currencyCode"
                  value={formData.currencyCode}
                  onChange={handleChange}
                  disabled
                  shakeKey={shakeKey}
                  error={errors.currencyCode}
                />

                <div className="divider md:col-span-2 my-2 text-xs font-bold text-base-content/40 uppercase tracking-widest text-center whitespace-normal break-words sm:whitespace-nowrap px-1">
                  Identidad Visual
                </div>

                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <ComerziaSingleImageUploader
                    label="Logo de la Empresa"
                    value={companyLogo}
                    onChange={setCompanyLogo}
                    helperText="Formato: PNG o JPG. Se usará en cabecera, sidebar y reportes."
                    compact
                  />
                  <ComerziaSingleImageUploader
                    label="Logo para Tickets"
                    value={ticketLogo}
                    onChange={setTicketLogo}
                    helperText="Optimizado para impresión en tickets y recibos térmicos."
                    compact
                  />
                  <ComerziaSingleImageUploader
                    label="Código QR de Cobro"
                    value={companyQr}
                    onChange={setCompanyQr}
                    helperText="Imagen del QR de la empresa para mostrar en terminal al cobrar."
                    compact
                  />
                </div>

                <div className="divider md:col-span-2 my-2 text-xs font-bold text-base-content/40 uppercase tracking-widest text-center whitespace-normal break-words sm:whitespace-nowrap px-1">
                  Facturación e Impuestos
                </div>

                <ComerziaInput
                  label="Nombre del Impuesto"
                  name="taxName"
                  value={formData.taxName}
                  onChange={handleChange}
                  placeholder="Ej. IVA"
                  maxLength={20}
                  helperText="Se mostrará en los recibos"
                />

                <ComerziaInput
                  label="Porcentaje de Impuesto (%)"
                  name="taxPercentage"
                  type="number"
                  value={formData.taxPercentage}
                  onChange={handleChange}
                  placeholder="0.00"
                />

                <div className="md:col-span-2">
                  <ComerziaInput
                    label="Mensaje al pie del Ticket"
                    name="ticketFooterText"
                    value={formData.ticketFooterText}
                    onChange={handleChange}
                    placeholder="¡Gracias por su preferencia! Vuelva pronto..."
                  />
                </div>

                </>}
                {tab === 'business' && <>
                {inventoryTrackingEnabled && <>
                <div className="divider md:col-span-2 my-2 text-xs font-bold text-base-content/40 uppercase tracking-widest text-center whitespace-normal break-words sm:whitespace-nowrap px-1">
                  Inventario y Reabastecimiento por Defecto
                </div>

                <ComerziaInput
                  label="Stock Mínimo por Defecto"
                  name="defaultMinStock"
                  type="number"
                  value={formData.defaultMinStock ?? 0}
                  onChange={handleChange}
                  placeholder="0"
                  min={0}
                  helperText="Umbral base de alerta de stock bajo cuando la variante no tiene límite asignado"
                  error={errors.defaultMinStock}
                  shakeKey={shakeKey}
                />

                <ComerziaInput
                  label="Stock Ideal por Defecto"
                  name="defaultIdealStock"
                  type="number"
                  value={formData.defaultIdealStock ?? 0}
                  onChange={handleChange}
                  placeholder="0"
                  min={0}
                  helperText="Meta base de abastecimiento sugerida para compras y reposición"
                  error={errors.defaultIdealStock}
                  shakeKey={shakeKey}
                />
                </>}

                <div className="divider md:col-span-2 my-2 text-xs font-bold text-base-content/40 uppercase tracking-widest text-center whitespace-normal break-words sm:whitespace-nowrap px-1">
                  Módulos de Punto de Venta, Inventario y Facturación
                </div>

                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 bg-base-200/50 rounded-xl border border-base-200 flex items-center justify-between gap-3 sm:col-span-2">
                    <div className="pr-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-base-content font-bold">
                          Control de Inventario y Stock
                        </span>
                        {!inventoryTrackingAllowedByPlan ? (
                          <span className="badge badge-warning badge-xs font-bold gap-1">
                            <Lock className="w-2.5 h-2.5" />
                            Plan Inicial
                          </span>
                        ) : !inventoryTrackingEnabled ? (
                          <span className="badge badge-info badge-outline badge-xs font-semibold gap-1">
                            <Sparkles className="w-2.5 h-2.5" />
                            Disponible para activar
                          </span>
                        ) : null}
                      </div>
                      <span className="text-[11px] text-base-content/60 block mt-0.5">
                        {!inventoryTrackingAllowedByPlan
                          ? 'Tu plan Free opera en Modo Sin Stock (solo ventas y analítica de demanda). Mejora al plan Inicial para desbloquear control de existencias, costo base y dashboards de ganancia neta.'
                          : inventoryTrackingEnabled
                            ? 'Activo: requiere entradas de stock con costo para vender y habilita reportes de inventario y ganancia neta.'
                            : 'Desactivado (Modo Sin Stock): permite vender con solo crear producto, variantes y precios. Puedes activar el control de stock cuando estés listo para cargar tu inventario inicial.'}
                      </span>
                      {!inventoryTrackingAllowedByPlan && (
                        <Link
                          to="/organization/subscription"
                          className="btn btn-xs btn-primary btn-outline mt-2 gap-1"
                        >
                          <Sparkles className="w-3 h-3" />
                          Ver planes
                        </Link>
                      )}
                    </div>
                    <ComerziaSwitch
                      disabled={!canManageSettings || isSaving || !inventoryTrackingAllowedByPlan}
                      checked={inventoryTrackingEnabled}
                      onChange={() => {
                        if (inventoryTrackingAllowedByPlan) {
                          setFormData(prev => ({ ...prev, inventoryTrackingEnabled: !inventoryTrackingEnabled }));
                        }
                      }}
                    />
                  </div>

                  <div className="p-3.5 bg-base-200/50 rounded-xl border border-base-200 flex items-center justify-between">
                    <div className="pr-3">
                      <span className="text-xs text-base-content font-bold block">
                        Asignación y Registro de Clientes
                      </span>
                      <span className="text-[11px] text-base-content/60 block mt-0.5">
                        Permite registrar y asociar clientes a las ventas en historial y terminal de cobro.
                      </span>
                    </div>
                    <ComerziaSwitch
                      disabled={!canManageSettings || isSaving}
                      checked={formData.saleCustomerRegistrationEnabled ?? true}
                      onChange={() => setFormData(prev => ({ ...prev, saleCustomerRegistrationEnabled: !(prev.saleCustomerRegistrationEnabled ?? true) }))}
                    />
                  </div>

                  <div className="p-3.5 bg-base-200/50 rounded-xl border border-base-200 flex items-center justify-between">
                    <div className="pr-3">
                      <span className="text-xs text-base-content font-bold block">
                        Impresión de Tickets Térmicos
                      </span>
                      <span className="text-[11px] text-base-content/60 block mt-0.5">
                        Habilita la emisión y reimpresión de tickets de venta y vinculación de tickeras en cajas.
                      </span>
                    </div>
                    <ComerziaSwitch
                      disabled={!canManageSettings || isSaving}
                      checked={formData.receiptPrintingEnabled ?? true}
                      onChange={() => setFormData(prev => ({ ...prev, receiptPrintingEnabled: !(prev.receiptPrintingEnabled ?? true) }))}
                    />
                  </div>
                </div>
                </>}
              </fieldset>

              {/* ACTION BUTTONS */}
              <div className="card-actions justify-end border-t border-base-200 pt-6 mt-auto w-full">
                <BtnSave disabled={!canManageSettings} onClick={handleSaveClick} isLoading={isSaving} label="Guardar Cambios" responsive={false} className="w-full sm:w-auto" />
              </div>

            </div>
          </div>
        </div>

        </>}
      </div>

      <ComerziaModal
        isOpen={pendingInventoryToggle !== null}
        onClose={() => setPendingInventoryToggle(null)}
        title={pendingInventoryToggle ? 'Activar control de inventario y stock' : 'Desactivar control de inventario (Modo Sin Stock)'}
        size="sm"
        actions={
          <div className="flex justify-end gap-2 w-full">
            <ComerziaButton variant="ghost" label="Cancelar" onClick={() => setPendingInventoryToggle(null)} />
            <ComerziaButton
              variant="primary"
              label="Confirmar cambio"
              onClick={handleConfirmInventoryChange}
            />
          </div>
        }
      >
        <div className="space-y-3 text-sm text-base-content/80">
          {pendingInventoryToggle ? (
            <>
              <p>Al activar el control de inventario, las nuevas ventas volverán a descontar stock por lotes FIFO y requerirán entradas de stock activas.</p>
              <p className="text-xs text-warning font-medium">
                Recomendación: verifica o realiza un conteo físico de tu inventario existente antes de vender. No debe haber pedidos pendientes de cobro para aplicar este cambio.
              </p>
            </>
          ) : (
            <>
              <p>Al pasar a <strong>Modo Sin Stock</strong>, podrás vender cualquier producto/variante con precio activo sin registrar entradas ni costos de inventario.</p>
              <p className="text-xs text-base-content/60">
                Tu historial de lotes y ventas anteriores se conserva intacto. Los módulos de inventario físico y las métricas de costo/ganancia se ocultarán mientras este modo esté activo. No debe haber pedidos pendientes de cobro para aplicar este cambio.
              </p>
            </>
          )}
        </div>
      </ComerziaModal>
    </div>
  );
};
