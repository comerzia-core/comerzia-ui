import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { hardwareService } from '../services/hardwareService';
import { labelService, getLabelError } from '../services/labelService';
import { HwPrintJobStatusCode, type HwDeviceResponse, type HwPrintJobResponse } from '../types/hardware';
import type { CustomLabelContext, CustomLabelPreview } from '../types/labels';
import { getLabelQuantityError } from '../utils/labelRolls';

interface BarcodeLayoutConstraints {
  barcode: string;
  logoAllowed: boolean;
  priceAllowed: boolean;
  nameAllowed: boolean;
}

const parsePositivePrice = (raw: string): number | null => {
  const trimmed = raw.trim().replace(',', '.');
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0.01 ? parsed : null;
};

export const useCustomLabelPrinting = (initialDevice: HwDeviceResponse | null, isOpen: boolean, isBarcodePrinter: boolean, onJobCreated?: () => void) => {
  const deviceId = initialDevice?.id ?? '';
  const [liveDevice, setLiveDevice] = useState<HwDeviceResponse | null>(initialDevice);
  const [context, setContext] = useState<CustomLabelContext | null>(null);
  const [isLoadingContext, setIsLoadingContext] = useState(false);

  const [productName, setProductName] = useState('Producto de Prueba');
  const [barcode, setBarcode] = useState('7751234567890');
  const [price, setPrice] = useState('19.90');

  const [logoChoice, setIncludeLogo] = useState(false);
  const [priceChoice, setIncludePrice] = useState(true);
  const [nameChoice, setIncludeName] = useState(true);
  const [includeBarcode, setIncludeBarcode] = useState(true);

  const [constraints, setConstraints] = useState<BarcodeLayoutConstraints | null>(null);
  const [quantitySelection, setQuantitySelection] = useState<{ columns: number; value: string } | null>(null);
  const [previewResult, setPreviewResult] = useState<{ key: string; data: CustomLabelPreview } | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [job, setJob] = useState<HwPrintJobResponse | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const submitLock = useRef(false);

  useEffect(() => {
    if (!isOpen || !initialDevice) return;
    setLiveDevice(initialDevice);
    setSubmitted(false);
    setError('');
    setJob(null);
    setPreviewResult(null);
    setConstraints(null);
    setQuantitySelection(null);
  }, [isOpen, deviceId, initialDevice]);

  useEffect(() => {
    if (!isOpen || !deviceId || !isBarcodePrinter) return;
    let active = true;
    const controller = new AbortController();
    setIsLoadingContext(true);

    const loadDevice = () =>
      hardwareService.getDeviceById(deviceId)
        .then(updated => { if (active) setLiveDevice(updated); })
        .catch(() => { /* conserva último snapshot conocido */ });

    void loadDevice();
    labelService.customContext(deviceId, controller.signal)
      .then(ctx => {
        if (!active || controller.signal.aborted) return;
        setContext(ctx);
        setIncludeLogo(ctx.logoAvailable);
      })
      .catch((err: unknown) => {
        if (!axios.isCancel(err) && active) {
          setError(getLabelError(err, 'No se pudo consultar el rollo calibrado de la impresora.'));
        }
      })
      .finally(() => {
        if (active && !controller.signal.aborted) setIsLoadingContext(false);
      });

    const timer = window.setInterval(() => { void loadDevice(); }, 20000);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
    };
  }, [isOpen, deviceId, isBarcodePrinter, refreshKey]);

  const cleanBarcode = barcode.trim();
  const cleanName = productName.trim();
  const parsedPrice = parsePositivePrice(price);

  const activeConstraints = includeBarcode && constraints?.barcode === cleanBarcode ? constraints : null;
  const logoAvailable = Boolean(context?.logoAvailable);
  const logoAllowed = !includeBarcode || (activeConstraints ? activeConstraints.logoAllowed : true);
  const priceAllowed = !includeBarcode || (activeConstraints ? activeConstraints.priceAllowed : true);
  const nameAllowed = !includeBarcode || (activeConstraints ? activeConstraints.nameAllowed : true);

  const effectiveIncludeLogo = logoChoice && logoAvailable && logoAllowed;
  const effectiveIncludePrice = priceChoice && priceAllowed;
  const effectiveIncludeName = nameChoice && nameAllowed;
  const effectiveIncludeBarcode = includeBarcode;

  const hasAnyActiveField = effectiveIncludeLogo || effectiveIncludePrice || effectiveIncludeName || effectiveIncludeBarcode;
  const nameInputError = effectiveIncludeName && !cleanName ? 'El nombre del producto es requerido' : undefined;
  const barcodeInputError = effectiveIncludeBarcode
    ? (!cleanBarcode ? 'El código de barras es requerido' : (!/^[ -~]{1,50}$/.test(cleanBarcode) ? 'Use caracteres ASCII (máx. 50)' : undefined))
    : undefined;
  const priceInputError = effectiveIncludePrice && parsedPrice === null ? 'Ingrese un precio mayor a 0' : undefined;

  const inputsValidForPreview =
    Boolean(context?.rollCalibrated) &&
    hasAnyActiveField &&
    !nameInputError &&
    !barcodeInputError &&
    !priceInputError;

  const selectionKey = JSON.stringify([
    deviceId,
    effectiveIncludeName ? cleanName : '',
    effectiveIncludeBarcode ? cleanBarcode : '',
    effectiveIncludePrice ? parsedPrice : null,
    effectiveIncludeLogo,
    effectiveIncludePrice,
    effectiveIncludeName,
    effectiveIncludeBarcode,
    refreshKey,
  ]);

  const preview = inputsValidForPreview && previewResult?.key === selectionKey ? previewResult.data : null;
  const columns = preview?.columns ?? context?.columns ?? 1;
  const quantity = quantitySelection?.columns === columns ? quantitySelection.value : String(columns);
  const setQuantity = (value: string) => setQuantitySelection({ columns, value });
  const quantityError = getLabelQuantityError(quantity, columns);
  const quantityValid = quantityError === undefined;

  useEffect(() => {
    if (!isOpen || !isBarcodePrinter || !deviceId || !inputsValidForPreview) {
      setIsPreviewLoading(false);
      return;
    }
    const controller = new AbortController();
    setIsPreviewLoading(true);
    setError('');

    const timer = window.setTimeout(() => {
      labelService.customPreview(
        {
          deviceId,
          productName: effectiveIncludeName ? cleanName : '',
          barcode: effectiveIncludeBarcode ? cleanBarcode : '',
          price: effectiveIncludePrice ? parsedPrice : null,
          includeLogo: effectiveIncludeLogo,
          includePrice: effectiveIncludePrice,
          includeName: effectiveIncludeName,
          includeBarcode: effectiveIncludeBarcode,
        },
        controller.signal,
      )
        .then(data => {
          if (controller.signal.aborted) return;
          if (effectiveIncludeBarcode) {
            setConstraints({
              barcode: cleanBarcode,
              logoAllowed: data.logoAllowed,
              priceAllowed: data.priceAllowed,
              nameAllowed: data.nameAllowed,
            });
          }
          const returnedKey = JSON.stringify([
            deviceId,
            data.effectiveIncludeName ? cleanName : '',
            data.effectiveIncludeBarcode ? cleanBarcode : '',
            data.effectiveIncludePrice ? parsedPrice : null,
            data.effectiveIncludeLogo,
            data.effectiveIncludePrice,
            data.effectiveIncludeName,
            data.effectiveIncludeBarcode,
            refreshKey,
          ]);
          setPreviewResult({ key: returnedKey, data });
        })
        .catch((err: unknown) => {
          if (!axios.isCancel(err)) {
            setError(getLabelError(err, 'No se pudo generar la vista previa de la etiqueta.'));
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsPreviewLoading(false);
        });
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    isOpen,
    isBarcodePrinter,
    deviceId,
    inputsValidForPreview,
    cleanName,
    cleanBarcode,
    parsedPrice,
    effectiveIncludeLogo,
    effectiveIncludePrice,
    effectiveIncludeName,
    effectiveIncludeBarcode,
    refreshKey,
    selectionKey,
  ]);

  useEffect(() => {
    if (!job || [HwPrintJobStatusCode.COMPLETED, HwPrintJobStatusCode.FAILED, HwPrintJobStatusCode.CANCELLED].some(s => s === Number(job.status))) {
      return;
    }
    let stopped = false;
    const timer = window.setInterval(() => {
      hardwareService.getPrintJobById(job.id)
        .then(updated => { if (!stopped) setJob(updated); })
        .catch((err: unknown) => { if (!stopped) setError(getLabelError(err, 'No se pudo consultar el estado de la impresión.')); });
    }, 2000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [job]);

  const activeDevice = liveDevice ?? initialDevice;
  const printerReady = Boolean(
    activeDevice?.reachable &&
    activeDevice?.ready &&
    activeDevice.lastCheckedAt &&
    Date.parse(activeDevice.lastCheckedAt) >= Date.now() - 90000,
  );
  const rollReady = Boolean(context?.rollCalibrated);

  const rollInfoText = context?.rollName && context.widthMm && context.heightMm
    ? `${context.rollName} · ${context.widthMm} × ${context.heightMm} mm${context.columns && context.columns > 1 ? ` · ${context.columns} columnas` : ''}${!context.rollCalibrated ? ' (pendiente de confirmar)' : ''}`
    : activeDevice?.loadedRollName
      ? `${activeDevice.loadedRollName} (sin calibración vigente)`
      : 'Sin rollo calibrado';

  const print = async () => {
    if (submitLock.current) return;
    setSubmitted(true);
    if (!hasAnyActiveField || nameInputError || barcodeInputError || priceInputError || !quantityValid || !preview || !rollReady || !printerReady) {
      setShakeKey(prev => prev + 1);
      if (!hasAnyActiveField) setError('Activa al menos una opción para imprimir la etiqueta.');
      else if (!rollReady) setError(context?.rollMessage || 'Calibra y confirma un rollo en esta impresora antes de imprimir.');
      else if (!printerReady) setError('La impresora no está disponible o su estado no está actualizado.');
      return;
    }

    submitLock.current = true;
    setIsSubmitting(true);
    setError('');
    try {
      const created = await labelService.customPrint({
        deviceId,
        productName: preview.effectiveIncludeName ? cleanName : '',
        barcode: preview.effectiveIncludeBarcode ? cleanBarcode : '',
        price: preview.effectiveIncludePrice ? parsedPrice : null,
        includeLogo: preview.effectiveIncludeLogo,
        includePrice: preview.effectiveIncludePrice,
        includeName: preview.effectiveIncludeName,
        includeBarcode: preview.effectiveIncludeBarcode,
        quantity: Number(quantity),
        fingerprint: preview.fingerprint,
      });
      setJob(created);
      onJobCreated?.();
    } catch (err: unknown) {
      setError(getLabelError(err, 'No se pudo enviar la impresión personalizada.'));
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    device: activeDevice,
    context,
    isLoadingContext,
    rollInfoText,
    rollReady,
    printerReady,
    productName,
    setProductName,
    barcode,
    setBarcode,
    price,
    setPrice,
    logoAvailable,
    logoAllowed,
    priceAllowed,
    nameAllowed,
    includeLogo: effectiveIncludeLogo,
    setIncludeLogo,
    includePrice: effectiveIncludePrice,
    setIncludePrice,
    includeName: effectiveIncludeName,
    setIncludeName,
    includeBarcode: effectiveIncludeBarcode,
    setIncludeBarcode,
    hasAnyActiveField,
    nameInputError,
    barcodeInputError,
    priceInputError,
    columns,
    maximumQuantity: Math.floor(1000 / columns) * columns,
    rowCount: quantityValid ? Number(quantity) / columns : null,
    quantity,
    setQuantity,
    quantityValid,
    quantityError,
    preview,
    isPreviewLoading,
    isSubmitting,
    submitted,
    error,
    job,
    shakeKey,
    print,
    refreshPreview: () => {
      setPreviewResult(null);
      setRefreshKey(v => v + 1);
    },
  };
};
