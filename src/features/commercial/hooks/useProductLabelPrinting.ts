import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { DICTIONARIES } from '../../../config/dictionaries';
import { useLoadDictionaries } from '../../../hooks/useLoadDictionaries';
import { useAuthStore } from '../../../stores/useAuthStore';
import { labelService, getLabelError } from '../../pos/services/labelService';
import { hardwareService } from '../../pos/services/hardwareService';
import { HwPrintJobStatusCode, type HwPrintJobResponse, type HwDeviceResponse } from '../../pos/types/hardware';
import type { LabelContent, LabelPreview, LabelPrintOptions } from '../../pos/types/labels';
import { getLabelQuantityError } from '../../pos/utils/labelRolls';
import { canTriggerLabelPrint, isTerminalPrintJobStatus } from '../../pos/utils/labelPrintState';

export const useProductLabelPrinting = (productId: string) => {
  const profile = useAuthStore(state => state.userProfile);
  const { options, isLoading: isLoadingLookups, error: lookupError, reload: reloadLookups } = useLoadDictionaries(
    [DICTIONARIES.LABEL_VARIANT, DICTIONARIES.LABEL_ROLL_SIZE, DICTIONARIES.LABEL_PRINTER],
    { scope: `${profile?.id}:${profile?.companySettings?.id}`, productId },
  );
  const variantOptions = options[DICTIONARIES.LABEL_VARIANT];
  const rollOptions = options[DICTIONARIES.LABEL_ROLL_SIZE];
  const printerOptions = options[DICTIONARIES.LABEL_PRINTER];
  const [variantId, setVariantId] = useState('');
  const [rollSelection, setRollSelection] = useState<{ deviceId: string; value: string } | null>(null);
  const [deviceId, setDeviceId] = useState('');
  const [quantitySelection, setQuantitySelection] = useState<{ rollId: string; value: string } | null>(null);
  const [logoChoice, setIncludeLogo] = useState(false);
  const [priceChoice, setIncludePrice] = useState(false);
  const [nameChoice, setIncludeName] = useState(true);
  const [optionsResult, setOptionsResult] = useState<{ key: string; data: LabelPrintOptions } | null>(null);
  const [content, setContent] = useState<LabelContent | null>(null);
  const [previewResult, setPreviewResult] = useState<{ key: string; data: LabelPreview } | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [job, setJob] = useState<HwPrintJobResponse | null>(null);
  const [device, setDevice] = useState<HwDeviceResponse | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const submitLock = useRef(false);
  const printedPreviewIds = useRef<Set<string>>(new Set());
  const currentVariantId = variantOptions.some(option => String(option.value) === variantId) ? variantId : String(variantOptions[0]?.value || '');
  const currentDeviceId = printerOptions.some(option => String(option.value) === deviceId) ? deviceId : String(printerOptions[0]?.value || '');
  const currentDevice = device?.id === currentDeviceId ? device : null;
  const calibratedRollId = Number(currentDevice?.calibrationStatus) === HwPrintJobStatusCode.COMPLETED && currentDevice?.rollVerifiedAt
    ? currentDevice.loadedRollSizeId : null;
  const preferredRollId = rollSelection?.deviceId === currentDeviceId ? rollSelection.value : calibratedRollId;
  const currentRollId = rollOptions.some(option => String(option.value) === preferredRollId) ? String(preferredRollId) : String(rollOptions[0]?.value || '');

  const clearJobState = () => {
    setJob(null);
    setError('');
  };

  const handleSetVariantId = (value: string) => {
    clearJobState();
    setVariantId(value);
  };

  const setRollSizeId = (value: string) => {
    clearJobState();
    setRollSelection({ deviceId: currentDeviceId, value });
    setQuantitySelection(null);
  };

  const handleSetDeviceId = (value: string) => {
    clearJobState();
    setDeviceId(value);
  };

  const currentContent = content?.variantId === currentVariantId ? content : null;
  const optionsKey = JSON.stringify([currentVariantId, currentRollId, refreshKey]);
  const printOptions = optionsResult?.key === optionsKey ? optionsResult.data : null;
  const includeLogo = logoChoice && Boolean(currentContent?.logoAvailable && printOptions?.logoAllowed);
  const includePrice = priceChoice && Boolean(currentContent?.priceAvailable && printOptions?.priceAllowed);
  const includeName = nameChoice && Boolean(printOptions?.nameAllowed);
  const selectionKey = JSON.stringify([currentVariantId, currentRollId, includeLogo, includePrice, includeName, refreshKey]);
  const preview = previewResult?.key === selectionKey ? previewResult.data : null;
  const columns = preview?.columns ?? 1;
  const quantity = quantitySelection?.rollId === currentRollId ? quantitySelection.value : String(columns);
  const setQuantity = (value: string) => {
    clearJobState();
    setQuantitySelection({ rollId: currentRollId, value });
  };
  const handleSetIncludeLogo = (value: boolean) => {
    clearJobState();
    setIncludeLogo(value);
  };
  const handleSetIncludePrice = (value: boolean) => {
    clearJobState();
    setIncludePrice(value);
  };
  const handleSetIncludeName = (value: boolean) => {
    clearJobState();
    setIncludeName(value);
  };

  useEffect(() => {
    if (!currentDeviceId) return;
    let current = true;
    const load = () => hardwareService.getDeviceById(currentDeviceId)
      .then(device => { if (current) setDevice(device); })
      .catch((error: unknown) => { if (current) { setDevice(null); setError(getLabelError(error, 'No se pudo verificar la impresora.')); } });
    void load();
    const timer = window.setInterval(() => { void load(); }, 20000);
    return () => { current = false; window.clearInterval(timer); };
  }, [currentDeviceId]);

  useEffect(() => {
    if (!currentVariantId || isLoadingLookups) return;
    const controller = new AbortController();
    setContent(null); setPreviewResult(null); setIncludeLogo(false); setIncludePrice(false); setError('');
    labelService.content(currentVariantId, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      setContent(data); setIncludeLogo(data.logoAvailable); setIncludePrice(data.priceAvailable);
    }).catch((error: unknown) => {
      if (!axios.isCancel(error)) setError(getLabelError(error, 'No se pudo cargar el contenido de la etiqueta.'));
    });
    return () => controller.abort();
  }, [currentVariantId, isLoadingLookups, refreshKey]);

  useEffect(() => {
    if (!currentVariantId || !currentRollId || isLoadingLookups) return;
    const controller = new AbortController();
    setError('');
    labelService.options(currentVariantId, currentRollId, controller.signal)
      .then(data => { if (!controller.signal.aborted) setOptionsResult({ key: optionsKey, data }); })
      .catch((error: unknown) => { if (!axios.isCancel(error)) setError(getLabelError(error, 'No se pudo validar el diseño de la etiqueta.')); });
    return () => controller.abort();
  }, [currentVariantId, currentRollId, optionsKey, isLoadingLookups]);

  useEffect(() => {
    if (!currentContent || !currentRollId || !printOptions || isLoadingLookups) { setIsPreviewLoading(false); return; }
    const controller = new AbortController();
    setIsPreviewLoading(true); setError('');
    const timer = window.setTimeout(() => {
      labelService.preview({ variantId: currentVariantId, rollSizeId: currentRollId, includeLogo, includePrice, includeName }, controller.signal)
        .then(data => { if (!controller.signal.aborted) setPreviewResult({ key: selectionKey, data }); })
        .catch((error: unknown) => { if (!axios.isCancel(error)) setError(getLabelError(error, 'No se pudo generar la previsualización.')); })
        .finally(() => { if (!controller.signal.aborted) setIsPreviewLoading(false); });
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [currentContent, currentRollId, currentVariantId, includeLogo, includePrice, includeName, selectionKey, isLoadingLookups, printOptions]);

  useEffect(() => {
    if (!job || isTerminalPrintJobStatus(Number(job.status))) return;
    let stopped = false;
    const timer = window.setInterval(() => {
      hardwareService.getPrintJobById(job.id).then(updated => { if (!stopped) setJob(updated); })
        .catch((error: unknown) => { if (!stopped) setError(getLabelError(error, 'No se pudo consultar el estado del trabajo.')); });
    }, 2000);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [job]);

  const printerReady = Boolean(currentDevice?.reachable && currentDevice?.ready && currentDevice.lastCheckedAt && Date.parse(currentDevice.lastCheckedAt) >= Date.now() - 90000);
  const rollReady = !currentDevice?.calibrationJobId || Boolean(Number(currentDevice.calibrationStatus) === HwPrintJobStatusCode.COMPLETED
    && currentDevice.rollVerifiedAt && currentDevice.loadedRollSizeId === currentRollId);
  const rollMessage = !currentDevice ? null : !currentDevice.loadedRollSizeId
    ? 'Si cambiaste de rollo, calibra la impresora.'
    : currentDevice.loadedRollSizeId !== currentRollId
      ? 'El rollo no coincide con el instalado.'
      : !rollReady ? 'Calibra el rollo y confirma su avance.' : null;
  const reloadDevice = async () => {
    try { if (currentDeviceId) setDevice(await hardwareService.getDeviceById(currentDeviceId)); }
    catch (error: unknown) { setError(getLabelError(error, 'No se pudo actualizar el rollo de la impresora.')); }
  };
  const quantityError = preview ? getLabelQuantityError(quantity, columns) : undefined;
  const quantityValid = preview !== null && quantityError === undefined;
  const canPrint = canTriggerLabelPrint({
    isSubmitting,
    hasPreview: preview !== null,
    isPreviewLoading,
    quantityValid,
    hasDevice: Boolean(currentDeviceId),
    printerReady,
    rollReady,
    activeJobStatus: job ? Number(job.status) : null,
  });

  const print = async () => {
    if (submitLock.current) return;
    if (!quantityValid || !preview || !currentDeviceId || !printerReady || !rollReady) { setShakeKey(value => value + 1); setError(quantityError || rollMessage || 'Seleccione rollo e impresora y revise la previsualización.'); return; }
    submitLock.current = true; setIsSubmitting(true); setError('');
    try {
      let previewToPrint = preview;
      if (printedPreviewIds.current.has(previewToPrint.previewId)) {
        previewToPrint = await labelService.preview({
          variantId: currentVariantId,
          rollSizeId: currentRollId,
          includeLogo,
          includePrice,
          includeName,
        });
        setPreviewResult({ key: selectionKey, data: previewToPrint });
      }
      const createdJob = await labelService.print(previewToPrint.previewId, currentDeviceId, Number(quantity));
      printedPreviewIds.current.add(previewToPrint.previewId);
      setJob(createdJob);
    }
    catch (error: unknown) { setError(getLabelError(error, 'No se pudo enviar la impresión.')); }
    finally { submitLock.current = false; setIsSubmitting(false); }
  };

  return {
    variantOptions, rollOptions, printerOptions, isLoadingLookups,
    variantId: currentVariantId, rollSizeId: currentRollId, deviceId: currentDeviceId,
    setVariantId: handleSetVariantId, setRollSizeId, setDeviceId: handleSetDeviceId, quantity, setQuantity, quantityValid, quantityError, columns,
    maximumQuantity: Math.floor(1000 / columns) * columns,
    rowCount: quantityValid ? Number(quantity) / columns : null,
    includeLogo, setIncludeLogo: handleSetIncludeLogo, includePrice, setIncludePrice: handleSetIncludePrice, includeName, setIncludeName: handleSetIncludeName,
    content: currentContent, printOptions, device: currentDevice, printerReady, preview, isPreviewLoading, isSubmitting, canPrint, job, shakeKey,
    error: lookupError ? getLabelError(lookupError, 'No se pudieron cargar los tamaños o las impresoras.') : error,
    rollReady, rollMessage, updateDevice: setDevice, reloadDevice,
    print, refreshPreview: () => { clearJobState(); setPreviewResult(null); setRefreshKey(value => value + 1); void reloadLookups(); },
  };
};
