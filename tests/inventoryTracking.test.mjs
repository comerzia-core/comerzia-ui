import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  filterMenuTree,
  INVENTORY_ONLY_ROUTES,
  isEffectiveInventoryTrackingEnabled,
} from '../src/utils/menuFilter.ts';

const sampleMenu = [
  {
    id: '1',
    name: 'Comercial',
    route: '',
    icon: 'Package',
    displayOrder: 1,
    children: [
      { id: '1-1', name: 'Productos', route: '/commercial/products', icon: '', displayOrder: 1, children: [] },
      { id: '1-2', name: 'Precios', route: '/commercial/prices', icon: '', displayOrder: 2, children: [] },
      { id: '1-3', name: 'Consulta Stock', route: '/commercial/stock-query', icon: '', displayOrder: 3, children: [] },
      { id: '1-4', name: 'Movimientos Stock', route: '/commercial/stock-movements', icon: '', displayOrder: 4, children: [] },
      { id: '1-5', name: 'Inventarios', route: '/commercial/inventories', icon: '', displayOrder: 5, children: [] },
      { id: '1-6', name: 'Reportes Stock', route: '/commercial/reports', icon: '', displayOrder: 6, children: [] },
      { id: '1-7', name: 'Valorización', route: '/commercial/valuation', icon: '', displayOrder: 7, children: [] },
      { id: '1-8', name: 'Pronóstico de Demanda', route: '/commercial/forecast', icon: '', displayOrder: 8, children: [] },
    ],
  },
  {
    id: '2',
    name: 'Finanzas',
    route: '',
    icon: 'DollarSign',
    displayOrder: 2,
    children: [
      { id: '2-1', name: 'Flujo de Caja', route: '/finance/cashflow', icon: '', displayOrder: 1, children: [] },
      { id: '2-2', name: 'Rentabilidad', route: '/finance/profit', icon: '', displayOrder: 2, children: [] },
      { id: '2-3', name: 'Análisis de Costos', route: '/finance/analysis', icon: '', displayOrder: 3, children: [] },
    ],
  },
  {
    id: '3',
    name: 'Solo Stock',
    route: '',
    icon: 'Boxes',
    displayOrder: 3,
    children: [
      { id: '3-1', name: 'Inventarios', route: '/commercial/inventories', icon: '', displayOrder: 1, children: [] },
    ],
  },
];

test('Modo Con Stock mantiene todas las rutas comerciales y financieras', () => {
  const filtered = filterMenuTree(sampleMenu, false, true);
  assert.equal(filtered.length, 3);
  assert.equal(filtered[0].children.length, 8);
  assert.equal(filtered[1].children.length, 3);
});

test('Modo Sin Stock oculta las 7 rutas exclusivas de inventario, mantiene Pronóstico de Demanda y elimina grupos vacíos', () => {
  assert.equal(INVENTORY_ONLY_ROUTES.size, 7);
  assert.equal(INVENTORY_ONLY_ROUTES.has('/commercial/forecast'), false);

  const filtered = filterMenuTree(sampleMenu, false, false);
  // Grupo "Solo Stock" queda vacío y se elimina
  assert.equal(filtered.length, 2);

  const commercialRoutes = filtered[0].children.map((item) => item.route);
  assert.deepEqual(commercialRoutes, [
    '/commercial/products',
    '/commercial/prices',
    '/commercial/forecast',
  ]);

  const financeRoutes = filtered[1].children.map((item) => item.route);
  assert.deepEqual(financeRoutes, ['/finance/cashflow']);
});

test('Plan Free fuerza Modo Sin Stock aunque el flag de configuración viniera en true; al subir a Inicial espera activación manual', () => {
  // Plan Free: bloqueado por plan
  assert.equal(
    isEffectiveInventoryTrackingEnabled({ inventoryTrackingAllowedByPlan: false, inventoryTrackingEnabled: true }),
    false
  );
  // Recién subido a Plan Inicial (flag apagado por venir de Free): sigue en Modo Sin Stock hasta activar manualmente
  assert.equal(
    isEffectiveInventoryTrackingEnabled({ inventoryTrackingAllowedByPlan: true, inventoryTrackingEnabled: false }),
    false
  );
  // Plan Inicial con switch activado manualmente: Modo Con Stock activo
  assert.equal(
    isEffectiveInventoryTrackingEnabled({ inventoryTrackingAllowedByPlan: true, inventoryTrackingEnabled: true }),
    true
  );
});
