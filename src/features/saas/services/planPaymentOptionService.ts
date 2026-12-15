import api from '../../../lib/axios';

export const planPaymentOptionService = {
  async save(code: number, months: number, settings: { receiverName: string; instructions: string }, qr: File | null): Promise<void> {
    const data = new FormData();
    data.append('settings', new Blob([JSON.stringify(settings)], { type: 'application/json' }));
    if (qr) data.append('qr', qr);
    await api.put('/saas/plans/' + code + '/payment-options/' + months, data, { headers: { 'Content-Type': undefined } });
  },
};
