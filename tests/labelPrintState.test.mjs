import test from 'node:test';
import assert from 'node:assert/strict';
import { canTriggerLabelPrint, isTerminalPrintJobStatus } from '../src/features/pos/utils/labelPrintState.ts';

const baseReady = {
  isSubmitting: false,
  hasPreview: true,
  isPreviewLoading: false,
  quantityValid: true,
  hasDevice: true,
  printerReady: true,
  rollReady: true,
  activeJobStatus: null,
};

test('isTerminalPrintJobStatus recognizes COMPLETED, FAILED, and CANCELLED only', () => {
  assert.equal(isTerminalPrintJobStatus(null), false);
  assert.equal(isTerminalPrintJobStatus(1141), false); // PENDING
  assert.equal(isTerminalPrintJobStatus(1142), false); // SENT
  assert.equal(isTerminalPrintJobStatus(1143), false); // PRINTING
  assert.equal(isTerminalPrintJobStatus(1144), true);  // COMPLETED
  assert.equal(isTerminalPrintJobStatus(1145), true);  // FAILED
  assert.equal(isTerminalPrintJobStatus(1146), true);  // CANCELLED
});

test('canTriggerLabelPrint blocks while submitting or active non-terminal job, and re-enables on completion or after variant change', () => {
  assert.equal(canTriggerLabelPrint(baseReady), true);
  assert.equal(canTriggerLabelPrint({ ...baseReady, isSubmitting: true }), false);
  assert.equal(canTriggerLabelPrint({ ...baseReady, activeJobStatus: 1141 }), false);
  assert.equal(canTriggerLabelPrint({ ...baseReady, activeJobStatus: 1143 }), false);

  // Re-enables once job reaches terminal state so user can print another batch of same variant
  assert.equal(canTriggerLabelPrint({ ...baseReady, activeJobStatus: 1144 }), true);
  assert.equal(canTriggerLabelPrint({ ...baseReady, activeJobStatus: 1145 }), true);
  assert.equal(canTriggerLabelPrint({ ...baseReady, activeJobStatus: 1146 }), true);

  // After switching variant (job cleared -> activeJobStatus null), re-enables once preview finishes loading
  assert.equal(canTriggerLabelPrint({ ...baseReady, isPreviewLoading: true, activeJobStatus: null }), false);
  assert.equal(canTriggerLabelPrint({ ...baseReady, hasPreview: false, activeJobStatus: null }), false);
  assert.equal(canTriggerLabelPrint({ ...baseReady, activeJobStatus: null }), true);
});
