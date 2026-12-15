import { useEffect, useState } from 'react';
import { usePlatformData, usePlatformAction } from './usePlatformData';
import { planPaymentOptionService } from '../services/planPaymentOptionService';
export interface PlanPaymentOption { months: number; qrUrl: string; receiverName: string; instructions: string | null; currency: string; }
export function usePlanPaymentOptions(code: number) {
  const query = usePlatformData<PlanPaymentOption[]>('/saas/plans/' + code + '/payment-options');
  const [months, setMonths] = useState(1); const [receiverName, setReceiverName] = useState('');
  const [instructions, setInstructions] = useState(''); const [qr, setQr] = useState<File | null>(null); const [error, setError] = useState('');
  const selected = query.data?.find(item => item.months === months);
  useEffect(() => { setReceiverName(selected?.receiverName ?? ''); setInstructions(selected?.instructions ?? ''); setQr(null); setError(''); }, [selected, months]);
  const save = usePlatformAction(() => planPaymentOptionService.save(code, months, { receiverName, instructions }, qr));
  const submit = (onSuccess: () => void) => {
    if (!receiverName.trim() || (!qr && !selected)) { setError('Indica el titular y carga el QR de este plan y período.'); return; }
    save.mutate(undefined, { onSuccess });
  };
  return { query, months, setMonths, receiverName, setReceiverName, instructions, setInstructions, selected, setQr, error, save, submit };
}
