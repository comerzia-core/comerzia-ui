export type BranchSelectorMode = 'HIDDEN' | 'STATIC' | 'SELECT';

export type NewSaleCheckoutMode = 'EDIT' | 'DIRECT_CHECKOUT' | 'SEND_TO_REGISTER';

export type DirectShiftStatus = 'NONE' | 'ACTIVE_MATCH' | 'ACTIVE_OTHER_BRANCH' | 'CLOSED';

export interface ActiveShiftSnapshot {
  id: string;
  cashName?: string;
  branchName?: string;
  branchId?: string | null;
  openedAt?: string;
}

export interface NewSaleCheckoutState {
  canDirectCheckoutByPermission: boolean;
  mode: NewSaleCheckoutMode;
  shiftStatus: DirectShiftStatus;
  buttonLabel: string;
}

export const resolveBranchSelectorMode = (
  hasSwitchBranchPerm: boolean,
  branchesCount: number
): BranchSelectorMode => {
  if (branchesCount <= 0) return 'HIDDEN';
  if (branchesCount === 1) return 'STATIC';
  return hasSwitchBranchPerm ? 'SELECT' : 'STATIC';
};

export const resolveNewSaleCheckoutState = (params: {
  isEditMode: boolean;
  canCreateSale: boolean;
  canProcessPayment: boolean;
  activeShift: ActiveShiftSnapshot | null;
  selectedBranchId?: string | null;
}): NewSaleCheckoutState => {
  const canDirectCheckoutByPermission = params.canCreateSale && params.canProcessPayment;

  if (params.isEditMode) {
    return {
      canDirectCheckoutByPermission,
      mode: 'EDIT',
      shiftStatus: canDirectCheckoutByPermission
        ? (params.activeShift ? 'ACTIVE_MATCH' : 'CLOSED')
        : 'NONE',
      buttonLabel: 'Actualizar Venta',
    };
  }

  if (!canDirectCheckoutByPermission) {
    return {
      canDirectCheckoutByPermission: false,
      mode: 'SEND_TO_REGISTER',
      shiftStatus: 'NONE',
      buttonLabel: 'Enviar a Caja',
    };
  }

  if (!params.activeShift) {
    return {
      canDirectCheckoutByPermission: true,
      mode: 'SEND_TO_REGISTER',
      shiftStatus: 'CLOSED',
      buttonLabel: 'Enviar a Caja',
    };
  }

  const selectedBranch = params.selectedBranchId?.trim() || null;
  const shiftBranch = params.activeShift.branchId?.trim() || null;

  if (selectedBranch && shiftBranch && selectedBranch !== shiftBranch) {
    return {
      canDirectCheckoutByPermission: true,
      mode: 'SEND_TO_REGISTER',
      shiftStatus: 'ACTIVE_OTHER_BRANCH',
      buttonLabel: 'Enviar a Caja',
    };
  }

  return {
    canDirectCheckoutByPermission: true,
    mode: 'DIRECT_CHECKOUT',
    shiftStatus: 'ACTIVE_MATCH',
    buttonLabel: 'Cobrar Ahora',
  };
};
