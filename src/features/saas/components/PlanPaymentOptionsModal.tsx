import { ComerziaModal } from '../../../components/ui/ComerziaModal';
import { ComerziaInput } from '../../../components/ui/ComerziaInput';
import { ComerziaSelect } from '../../../components/ui/ComerziaSelect';
import { BtnSave } from '../../../components/ui/CrudButtons';
import { usePlanPaymentOptions } from '../hooks/usePlanPaymentOptions';
export function PlanPaymentOptionsModal({ code, name, onClose }: { code: number; name: string; onClose: () => void }) {
  const state = usePlanPaymentOptions(code);
  return <ComerziaModal isOpen title={'QR de suscripción · ' + name} onClose={() => { if (!state.save.isPending) onClose(); }}
    actions={<BtnSave disabled={state.query.isPending || state.query.isError} isLoading={state.save.isPending} onClick={() => state.submit(onClose)} />}>
    <div className="space-y-4">
      <ComerziaSelect label="Período de cobro" value={state.months} disabled={state.save.isPending}
        options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `${i + 1} ${i ? 'meses' : 'mes'}` }))} onChange={event => state.setMonths(Number(event.target.value))} />
      <ComerziaInput label="Titular receptor" value={state.receiverName} maxLength={150} onChange={event => state.setReceiverName(event.target.value)} disabled={state.save.isPending} isRequired />
      <ComerziaInput label="Indicaciones de pago" value={state.instructions} maxLength={500} onChange={event => state.setInstructions(event.target.value)} disabled={state.save.isPending} />
      <ComerziaInput key={state.months} type="file" label="QR de este plan y período" accept="image/png,image/jpeg" disabled={state.save.isPending} onChange={event => state.setQr(event.target.files?.[0] ?? null)} />
      {state.selected && <img src={state.selected.qrUrl} alt="QR configurado" className="max-h-64 mx-auto object-contain" />}
      <p className="text-xs text-base-content/70">Cobro en BOB. El importe se calcula con el precio del plan y los meses elegidos. Confirma que el QR corresponde a ese importe. Los pagos enviados conservan el QR y las condiciones originales.</p>
      {(state.error || state.query.isError) && <p role="alert" className="text-error">{state.error || 'No se pudo cargar la configuración.'}</p>}
    </div>
  </ComerziaModal>;
}
