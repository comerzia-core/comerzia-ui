import { useState } from 'react';
import { ComerziaModal } from '../../../../components/ui/ComerziaModal';
import { ComerziaInput } from '../../../../components/ui/ComerziaInput';
import { ComerziaButton } from '../../../../components/ui/ComerziaButton';
import { ComerziaSwitch } from '../../../../components/ui/ComerziaSwitch';
import { BtnCancel, BtnPrint, BtnRefresh } from '../../../../components/ui/CrudButtons';
import { DICTIONARIES } from '../../../../config/dictionaries';
import { useLoadDictionaries } from '../../../../hooks/useLoadDictionaries';
import { hardwareService } from '../../services/hardwareService';
import { useCustomLabelPrinting } from '../../hooks/useCustomLabelPrinting';
import { useToast } from '../../../../context/ToastContext';
import {
  HwDeviceTypeCode,
  HwPrintJobTypeCode,
  type HwDeviceResponse,
} from '../../types/hardware';
import { Printer, Vault } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  device: HwDeviceResponse | null;
  onJobCreated?: () => void;
}

export const TestPrintModal = ({ isOpen, onClose, device, onJobCreated }: Props) => {
  const { error: toastError, success: toastSuccess } = useToast();
  const [isReceiptLoading, setIsReceiptLoading] = useState(false);
  const [receiptSubmitted, setReceiptSubmitted] = useState(false);
  const [receiptShakeKey, setReceiptShakeKey] = useState(0);

  const isBarcodePrinter = Number(device?.deviceType) === HwDeviceTypeCode.BARCODE_PRINTER;

  const custom = useCustomLabelPrinting(device, isOpen, isBarcodePrinter, onJobCreated);
  const { options } = useLoadDictionaries([DICTIONARIES.HW_PRINT_JOB_STATUS]);
  const jobStatusLabel = options[DICTIONARIES.HW_PRINT_JOB_STATUS]?.find(
    option => Number(option.value) === Number(custom.job?.status),
  )?.label;

  const [receiptData, setReceiptData] = useState({
    businessName: 'Comerzia POS - Ticket Demo',
    customer: 'Cliente Mostrador',
  });

  if (!device) return null;

  const activeDevice = custom.device ?? device;
  const locked = custom.isSubmitting || custom.job !== null;

  const handleReceiptTestPrint = async () => {
    setReceiptSubmitted(true);
    if (!receiptData.businessName.trim()) {
      setReceiptShakeKey(prev => prev + 1);
      toastError('El encabezado del ticket es requerido para la prueba.');
      return;
    }

    setIsReceiptLoading(true);
    try {
      await hardwareService.createPrintJob({
        deviceId: device.id,
        jobType: HwPrintJobTypeCode.RECEIPT_PRINT,
        payload: {
          invoiceNumber: 'TEST-0001',
          customer: receiptData.customer.trim() || 'Cliente Mostrador',
          items: [
            {
              description: receiptData.businessName.trim(),
              qty: 1,
              unitPrice: 10.0,
              total: 10.0,
            },
          ],
          total: 10.0,
          openDrawer: false,
        },
      });
      toastSuccess('Trabajo de impresión enviado a la cola');
      onJobCreated?.();
      onClose();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      toastError(errorObj.response?.data?.message || 'Error al enviar la prueba de impresión');
    } finally {
      setIsReceiptLoading(false);
    }
  };

  const handleOpenDrawerTest = async () => {
    setIsReceiptLoading(true);
    try {
      await hardwareService.createPrintJob({
        deviceId: device.id,
        jobType: HwPrintJobTypeCode.OPEN_DRAWER,
        payload: {
          reason: 'Prueba manual de apertura de gaveta',
        },
      });
      toastSuccess('Comando de apertura de gaveta enviado');
      onJobCreated?.();
      onClose();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      toastError(errorObj.response?.data?.message || 'Error al enviar comando a la gaveta');
    } finally {
      setIsReceiptLoading(false);
    }
  };

  const modalActions = isBarcodePrinter ? (
    <div className="flex flex-row items-center justify-center sm:justify-end gap-2 w-full">
      <BtnCancel
        onClick={onClose}
        disabled={custom.isSubmitting}
        label={custom.job ? 'Cerrar' : 'Cancelar'}
        responsive={true}
        className="flex-1 sm:flex-none sm:w-auto min-w-0"
      />
      <BtnPrint
        onClick={() => { void custom.print(); }}
        isLoading={custom.isSubmitting}
        disabled={
          locked ||
          !custom.preview ||
          custom.isPreviewLoading ||
          !custom.quantityValid ||
          !custom.printerReady ||
          !custom.rollReady
        }
        responsive={true}
        label="Imprimir"
        className="flex-1 sm:flex-none sm:w-auto min-w-0"
      />
    </div>
  ) : (
    <div className="flex flex-row flex-wrap sm:flex-nowrap items-center justify-center sm:justify-end gap-2 w-full">
      <ComerziaButton
        type="button"
        variant="ghost"
        label="Gaveta"
        icon={<Vault size={16} />}
        onClick={handleOpenDrawerTest}
        disabled={isReceiptLoading}
        responsive={true}
        className="flex-1 sm:flex-none sm:w-auto min-w-0"
      />
      <BtnCancel onClick={onClose} disabled={isReceiptLoading} responsive={true} className="flex-1 sm:flex-none sm:w-auto min-w-0" />
      <BtnPrint
        onClick={handleReceiptTestPrint}
        isLoading={isReceiptLoading}
        responsive={true}
        label="Imprimir"
        className="flex-1 sm:flex-none sm:w-auto min-w-0"
      />
    </div>
  );

  const isNameTruncated = Boolean(
    custom.includeName &&
    custom.preview?.displayName &&
    custom.preview.displayName.endsWith('…'),
  );

  return (
    <ComerziaModal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 text-primary">
          <Printer size={22} className="shrink-0" />
          <span>{isBarcodePrinter ? 'Imprimir Etiqueta Personalizada' : 'Prueba de Impresión'}</span>
        </div>
      }
      actions={modalActions}
      size={isBarcodePrinter ? 'md' : 'sm'}
      compact={isBarcodePrinter}
    >
      <div className="space-y-3 pt-1 min-w-0">
        {/* Cabecera informativa de impresora y tamaño de rollo calibrado (solo lectura) */}
        <div className="flex items-start gap-3 p-3 bg-base-200/50 rounded-xl border border-base-200 text-xs text-base-content/70">
          <Printer size={18} className="text-primary shrink-0 mt-0.5" />
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-semibold text-base-content truncate">{activeDevice.name}</span>
            <span>
              {activeDevice.ipAddress ? `IP: ${activeDevice.ipAddress}:${activeDevice.port || 9100}` : 'Conexión local / USB'}
            </span>
            {isBarcodePrinter && (
              <span>
                Tamaño del rollo:{' '}
                <span className="font-medium text-base-content">
                  {custom.isLoadingContext ? 'Consultando rollo calibrado…' : custom.rollInfoText}
                </span>
              </span>
            )}
          </div>
        </div>

        {isBarcodePrinter ? (
          <div className="space-y-3 min-w-0">
            <p role="status" className={`text-xs ${custom.printerReady ? 'text-base-content/70' : 'text-error'}`}>
              {!custom.printerReady
                ? ((activeDevice.statusKnown && activeDevice.readinessMessage) || 'Revisa la conexión de la impresora.')
                : 'Conexión verificada.'}
              {activeDevice.reachable && !activeDevice.statusKnown && ' Comprueba papel y tapa.'}
            </p>

            {custom.context && !custom.context.rollCalibrated && custom.context.rollMessage && (
              <p role="alert" className="text-xs text-error">
                {custom.context.rollMessage}
              </p>
            )}

            {/* Switches de elementos de la etiqueta */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1 text-sm">
              <label className="flex items-center gap-2 min-h-10">
                <ComerziaSwitch
                  checked={custom.includeLogo}
                  onChange={() => custom.setIncludeLogo(!custom.includeLogo)}
                  disabled={locked || !custom.logoAvailable || !custom.logoAllowed}
                />
                <span>Logo</span>
              </label>
              <label className="flex items-center gap-2 min-h-10">
                <ComerziaSwitch
                  checked={custom.includePrice}
                  onChange={() => custom.setIncludePrice(!custom.includePrice)}
                  disabled={locked || !custom.priceAllowed}
                />
                <span>Precio</span>
              </label>
              <label className="flex items-center gap-2 min-h-10">
                <ComerziaSwitch
                  checked={custom.includeName}
                  onChange={() => custom.setIncludeName(!custom.includeName)}
                  disabled={locked || !custom.nameAllowed}
                />
                <span>Nombre del producto</span>
              </label>
              <label className="flex items-center gap-2 min-h-10">
                <ComerziaSwitch
                  checked={custom.includeBarcode}
                  onChange={() => custom.setIncludeBarcode(!custom.includeBarcode)}
                  disabled={locked}
                />
                <span>Código de Barras</span>
              </label>
            </div>

            {custom.context && !custom.logoAvailable && (
              <p className="text-xs text-base-content/60">Sin logo cargado en configuración de empresa</p>
            )}

            {/* Campos editables personalizados */}
            <ComerziaInput
              label="Nombre del producto"
              value={custom.productName}
              onChange={e => custom.setProductName(e.target.value)}
              disabled={locked || !custom.includeName}
              isRequired={custom.includeName}
              maxLength={300}
              placeholder="Escribe el texto personalizado para la etiqueta"
              error={custom.submitted ? custom.nameInputError : undefined}
              shakeKey={custom.shakeKey}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <ComerziaInput
                label="Código de Barras"
                value={custom.barcode}
                onChange={e => custom.setBarcode(e.target.value)}
                disabled={locked || !custom.includeBarcode}
                isRequired={custom.includeBarcode}
                maxLength={50}
                error={custom.submitted || (custom.includeBarcode && Boolean(custom.barcode.trim()) && Boolean(custom.barcodeInputError)) ? custom.barcodeInputError : undefined}
                shakeKey={custom.shakeKey}
              />
              <ComerziaInput
                label="Precio"
                value={custom.price}
                onChange={e => custom.setPrice(e.target.value)}
                disabled={locked || !custom.includePrice}
                isRequired={custom.includePrice}
                error={custom.submitted || (custom.includePrice && Boolean(custom.price.trim()) && Boolean(custom.priceInputError)) ? custom.priceInputError : undefined}
                shakeKey={custom.shakeKey}
              />
              <ComerziaInput
                label="Cantidad total de etiquetas"
                type="number"
                min={custom.columns}
                max={custom.maximumQuantity}
                step={custom.columns}
                value={custom.quantity}
                onChange={e => custom.setQuantity(e.target.value)}
                disabled={locked || !custom.rollReady}
                isRequired
                error={custom.quantityError}
                shakeKey={custom.shakeKey}
              />
            </div>

            {custom.rollReady && (
              <p className="text-xs text-base-content/70">
                {custom.columns > 1 ? `Múltiplos de ${custom.columns}` : 'Etiquetas individuales'}
                {custom.rowCount !== null && ` · ${custom.rowCount} ${custom.rowCount === 1 ? 'fila' : 'filas'}`}
              </p>
            )}

            {/* Vista previa en tiempo real (1-bit idéntico a lo que se envía como BITMAP TSPL) */}
            <div className="rounded-2xl border border-base-200 bg-base-200/40 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm">Vista previa</span>
                <BtnRefresh
                  className="min-h-9"
                  label="Actualizar"
                  onClick={custom.refreshPreview}
                  disabled={locked || !custom.rollReady}
                  isLoading={custom.isPreviewLoading}
                />
              </div>

              {custom.isPreviewLoading ? (
                <div className="text-center py-8">
                  <span className="loading loading-spinner text-primary" />
                </div>
              ) : custom.preview ? (
                <>
                  <img
                    src={custom.preview.imageDataUrl}
                    alt={`Etiqueta: ${custom.preview.displayName || 'Personalizada'}`}
                    className="mx-auto bg-white border border-base-300 max-w-full"
                    style={{ maxHeight: 320, imageRendering: 'pixelated' }}
                  />
                  {custom.preview.codeFormatLabel && (
                    <p className="text-xs text-center text-base-content/60">
                      {custom.preview.codeFormatLabel}
                      {custom.preview.numbersVisible === false && ' · Sin números'}
                    </p>
                  )}
                  {isNameTruncated && (
                    <p className="text-xs text-center text-warning">
                      Espacio reducido: el texto se recortará como «{custom.preview.displayName}». Desactiva elementos opcionales si deseas mostrar más texto.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-base-content/60 text-center py-6">
                  {!custom.rollReady
                    ? 'Calibra un tamaño de rollo en esta impresora para generar la vista previa.'
                    : !custom.hasAnyActiveField
                      ? 'Activa al menos una opción (Logo, Precio, Nombre del producto o Código de Barras).'
                      : (custom.nameInputError || custom.barcodeInputError || custom.priceInputError || 'Completa los datos activos para ver la etiqueta.')}
                </p>
              )}
            </div>

            {custom.preview?.codeFormat === 'QR_CODE' && (custom.preview.codeModuleDots ?? 4) <= 3 && (
              <p className="text-xs text-error">Prueba la lectura antes de imprimir un lote.</p>
            )}
            {custom.error && (
              <p role="alert" className="text-sm text-error">
                {custom.error}
              </p>
            )}
            {custom.job && (
              <div role="status" className="alert text-sm flex flex-col items-start gap-1">
                <span>Impresión: {jobStatusLabel || 'Consultando estado…'}</span>
                {custom.job.errorMessage && <span className="text-error">{custom.job.errorMessage}</span>}
                <span className="text-xs text-base-content/70">Revisa las etiquetas en la impresora.</span>
              </div>
            )}
          </div>
        ) : (
          /* Formulario para prueba de tickets */
          <div className="space-y-3">
            <ComerziaInput
              label="Encabezado / Negocio"
              value={receiptData.businessName}
              onChange={e => setReceiptData(prev => ({ ...prev, businessName: e.target.value }))}
              isRequired
              error={receiptSubmitted && !receiptData.businessName.trim() ? 'El encabezado es requerido' : undefined}
              shakeKey={receiptShakeKey}
            />
            <ComerziaInput
              label="Cliente"
              value={receiptData.customer}
              onChange={e => setReceiptData(prev => ({ ...prev, customer: e.target.value }))}
            />
          </div>
        )}
      </div>
    </ComerziaModal>
  );
};
