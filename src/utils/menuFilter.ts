import type { MenuItem } from '../features/auth/types';

export interface InventorySettingsSnapshot {
    inventoryTrackingEnabled?: boolean;
    inventoryTrackingAllowedByPlan?: boolean;
}

export const isEffectiveInventoryTrackingEnabled = (
    companySettings?: InventorySettingsSnapshot | null
): boolean => {
    const allowedByPlan = companySettings?.inventoryTrackingAllowedByPlan ?? true;
    const enabledInSettings = companySettings?.inventoryTrackingEnabled ?? true;
    return allowedByPlan && enabledInSettings;
};

export const INVENTORY_ONLY_ROUTES = new Set([
    '/commercial/stock-query',
    '/commercial/stock-movements',
    '/commercial/inventories',
    '/commercial/reports',
    '/commercial/valuation',
    '/finance/profit',
    '/finance/analysis'
]);

/**
 * Filtra el árbol de menú de manera recursiva.
 * - Si la empresa tiene plan Perpetuo (705), oculta el ítem de "Suscripción y pagos".
 * - Si el control de inventario está deshabilitado, oculta los módulos exclusivos de stock y rentabilidad COGS.
 */
export const filterMenuTree = (
    items: MenuItem[],
    isPerpetual: boolean,
    inventoryTrackingEnabled = true
): MenuItem[] => {
    if (!items || items.length === 0) return [];

    return items
        .filter(item => {
            const route = item.route?.toLowerCase().trim() || '';
            const name = item.name?.toLowerCase().trim() || '';
            if (isPerpetual) {
                // Si la ruta o el nombre apuntan a suscripción y pagos, se omite
                if (route === '/organization/subscription' || route === '/subscription' || name.includes('suscripci')) {
                    return false;
                }
            }
            if (!inventoryTrackingEnabled && route && INVENTORY_ONLY_ROUTES.has(route)) {
                return false;
            }
            return true;
        })
        .map(item => {
            if (item.children && item.children.length > 0) {
                return {
                    ...item,
                    children: filterMenuTree(item.children, isPerpetual, inventoryTrackingEnabled)
                };
            }
            return item;
        })
        .filter(item => {
            // Si era un grupo padre sin ruta propia y tras el filtrado quedó sin hijos, se descarta
            if (item.children && item.children.length === 0 && !item.route) {
                return false;
            }
            return true;
        });
};
