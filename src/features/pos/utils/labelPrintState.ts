export const TERMINAL_PRINT_JOB_STATUSES = [1144, 1145, 1146] as const;

export function isTerminalPrintJobStatus(status?: number | null): boolean {
  if (status == null) return false;
  return (TERMINAL_PRINT_JOB_STATUSES as readonly number[]).includes(Number(status));
}

export interface LabelPrintReadinessInput {
  isSubmitting: boolean;
  hasPreview: boolean;
  isPreviewLoading: boolean;
  quantityValid: boolean;
  hasDevice: boolean;
  printerReady: boolean;
  rollReady: boolean;
  activeJobStatus?: number | null;
}

export function canTriggerLabelPrint(input: LabelPrintReadinessInput): boolean {
  if (
    input.isSubmitting ||
    !input.hasPreview ||
    input.isPreviewLoading ||
    !input.quantityValid ||
    !input.hasDevice ||
    !input.printerReady ||
    !input.rollReady
  ) {
    return false;
  }

  if (input.activeJobStatus != null && !isTerminalPrintJobStatus(input.activeJobStatus)) {
    return false;
  }

  return true;
}
