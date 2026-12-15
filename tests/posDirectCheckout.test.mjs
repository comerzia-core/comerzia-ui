import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  resolveBranchSelectorMode,
  resolveNewSaleCheckoutState,
} from '../src/utils/posDirectCheckout.ts';

test('Selector de sucursal oculta desplegable cuando hay 1 sola tienda y muestra badge estático', () => {
  assert.equal(resolveBranchSelectorMode(true, 0), 'HIDDEN');
  assert.equal(resolveBranchSelectorMode(true, 1), 'STATIC');
  assert.equal(resolveBranchSelectorMode(false, 1), 'STATIC');
  assert.equal(resolveBranchSelectorMode(true, 2), 'SELECT');
  assert.equal(resolveBranchSelectorMode(false, 2), 'STATIC');
});

test('Usuario con permisos SAL_SALES_CREATE + SAL_PROCESS_PAYMENT y turno activo en la sucursal ve Cobrar Ahora', () => {
  const state = resolveNewSaleCheckoutState({
    isEditMode: false,
    canCreateSale: true,
    canProcessPayment: true,
    activeShift: { id: 'sh-1', cashName: 'Caja 01', branchId: 'br-a', openedAt: '2026-12-15T12:00:00Z' },
    selectedBranchId: 'br-a',
  });
  assert.equal(state.canDirectCheckoutByPermission, true);
  assert.equal(state.mode, 'DIRECT_CHECKOUT');
  assert.equal(state.shiftStatus, 'ACTIVE_MATCH');
  assert.equal(state.buttonLabel, 'Cobrar Ahora');
});

test('Usuario con ambos permisos sin turno abierto opera en fallback Enviar a Caja con estado CLOSED', () => {
  const state = resolveNewSaleCheckoutState({
    isEditMode: false,
    canCreateSale: true,
    canProcessPayment: true,
    activeShift: null,
    selectedBranchId: 'br-a',
  });
  assert.equal(state.canDirectCheckoutByPermission, true);
  assert.equal(state.mode, 'SEND_TO_REGISTER');
  assert.equal(state.shiftStatus, 'CLOSED');
  assert.equal(state.buttonLabel, 'Enviar a Caja');
});

test('Usuario con turno en Sucursal A que cambia selector a Sucursal B pasa a Enviar a Caja (ACTIVE_OTHER_BRANCH)', () => {
  const state = resolveNewSaleCheckoutState({
    isEditMode: false,
    canCreateSale: true,
    canProcessPayment: true,
    activeShift: { id: 'sh-1', cashName: 'Caja 01', branchId: 'br-a' },
    selectedBranchId: 'br-b',
  });
  assert.equal(state.mode, 'SEND_TO_REGISTER');
  assert.equal(state.shiftStatus, 'ACTIVE_OTHER_BRANCH');
  assert.equal(state.buttonLabel, 'Enviar a Caja');
});

test('Usuario solo vendedor (sin SAL_PROCESS_PAYMENT) solo ve Enviar a Caja y nunca consulta turno', () => {
  const state = resolveNewSaleCheckoutState({
    isEditMode: false,
    canCreateSale: true,
    canProcessPayment: false,
    activeShift: { id: 'sh-1', cashName: 'Caja 01', branchId: 'br-a' },
    selectedBranchId: 'br-a',
  });
  assert.equal(state.canDirectCheckoutByPermission, false);
  assert.equal(state.mode, 'SEND_TO_REGISTER');
  assert.equal(state.shiftStatus, 'NONE');
  assert.equal(state.buttonLabel, 'Enviar a Caja');
});

test('Modo edición mantiene el botón Actualizar Venta aunque tenga turno activo', () => {
  const state = resolveNewSaleCheckoutState({
    isEditMode: true,
    canCreateSale: true,
    canProcessPayment: true,
    activeShift: { id: 'sh-1', cashName: 'Caja 01', branchId: 'br-a' },
    selectedBranchId: 'br-a',
  });
  assert.equal(state.mode, 'EDIT');
  assert.equal(state.buttonLabel, 'Actualizar Venta');
});
