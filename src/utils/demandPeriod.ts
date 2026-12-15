export type DemandPeriodMode = '30' | '90' | '180' | '365' | 'MONTH' | 'CUSTOM';

export interface DemandPeriodQuery {
  ready: boolean;
  daysHistory?: number;
  startDate?: string;
  endDate?: string;
  error?: string;
}

export const getCurrentYearMonth = (now: Date = new Date()): string => {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

export const resolveMonthRange = (yearMonth: string): { startDate: string; endDate: string } | null => {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return null;
  }
  const lastDay = new Date(year, month, 0).getDate();
  const paddedMonth = String(month).padStart(2, '0');
  const paddedLastDay = String(lastDay).padStart(2, '0');
  return {
    startDate: `${year}-${paddedMonth}-01`,
    endDate: `${year}-${paddedMonth}-${paddedLastDay}`,
  };
};

export const buildDemandPeriodParams = (
  mode: DemandPeriodMode,
  selectedMonth: string,
  customStart: string,
  customEnd: string
): DemandPeriodQuery => {
  if (mode === 'MONTH') {
    const range = resolveMonthRange(selectedMonth);
    if (!range) {
      return { ready: false, error: 'Selecciona un mes válido.' };
    }
    return { ready: true, startDate: range.startDate, endDate: range.endDate };
  }

  if (mode === 'CUSTOM') {
    if (!customStart || !customEnd) {
      return { ready: false };
    }
    if (customStart > customEnd) {
      return { ready: false, error: 'La fecha inicial no puede ser posterior a la fecha final.' };
    }
    return { ready: true, startDate: customStart, endDate: customEnd };
  }

  const days = Number(mode);
  return { ready: true, daysHistory: Number.isFinite(days) && days > 0 ? days : 90 };
};
