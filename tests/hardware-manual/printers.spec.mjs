import { test, expect } from '@playwright/test';
async function mock(page) {
 const counts={agents:0,devices:0,jobs:0,rolls:0,verify:0};
 let agent={id:'terminal',name:'Caja principal',branchName:'Centro',machineName:'PC',status:1101,isConnected:true,lastSeen:'2026-11-28T12:00:00Z',lastVerificationAt:null,lastVerificationConnected:null};
 await page.route('**/api/**',async route=>{
  const url=new URL(route.request().url());let json={};
  if(url.pathname.endsWith('/verify-connection')) {counts.verify++;agent={...agent,status:1102,lastVerificationAt:'2026-11-28T12:01:00Z',lastVerificationConnected:counts.verify===1};json={status:1102,connected:agent.lastVerificationConnected,verifiedAt:agent.lastVerificationAt};}
  else if(url.pathname.endsWith('/agents/terminal')) json=agent;
  else if(url.pathname.endsWith('/agents')) {counts.agents++;json={content:[agent]};}
  else if(url.pathname.endsWith('/devices')) {counts.devices++;json={content:[]};}
  else if(url.pathname.endsWith('/print-jobs')) {counts.jobs++;json={content:[]};}
  else if(url.pathname.endsWith('/roll-sizes')) {counts.rolls++;json={content:[],totalElements:0,totalPages:0};}
  await route.fulfill({json});
 });return counts;
}
for(const mobile of [false,true]) test(`manual verification and lazy tabs (${mobile?'mobile':'desktop'})`,async({page})=>{
 await page.setViewportSize(mobile?{width:390,height:844}:{width:1440,height:960});const counts=await mock(page);
 await page.goto('/tests/hardware-manual/index.html');
 const area=mobile?page.locator('article').first():page.getByRole('row').filter({hasText:'Caja principal'});
 await expect(area.getByText('Sin verificar',{exact:true}).first()).toBeVisible();
 expect(counts).toEqual({agents:1,devices:0,jobs:0,rolls:0,verify:0});
 await area.getByRole('button',{name:'Verificar conexión'}).click();await expect(area.getByText('En línea',{exact:true})).toBeVisible();
 await area.getByRole('button',{name:'Verificar conexión'}).click();await expect(area.getByText('Sin respuesta',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Impresoras Configuradas',exact:true}).click();await expect.poll(()=>counts.devices).toBe(1);expect(counts.agents).toBe(1);
 await page.getByRole('button',{name:'Cola de Impresión',exact:true}).click();await expect.poll(()=>counts.jobs).toBe(1);
 await page.getByRole('button',{name:'Terminales Vinculadas',exact:true}).click();await expect(area.getByText('Sin respuesta',{exact:true})).toBeVisible();expect(counts.agents).toBe(1);
 expect(counts.rolls).toBe(0);
 await page.getByRole('button',{name:'Tamaños de Rollos',exact:true}).click();await expect.poll(()=>counts.rolls).toBe(1);
 await page.getByRole('button',{name:'Terminales Vinculadas',exact:true}).click();await page.getByRole('button',{name:'Tamaños de Rollos',exact:true}).click();expect(counts.rolls).toBe(1);
});
for(const tab of ['devices','jobs','rolls'])test(`direct tab ${tab} requests only its dependencies`,async({page})=>{
 const counts=await mock(page);await page.goto(`/tests/hardware-manual/index.html?tab=${tab}`);
 await expect.poll(()=>counts[tab]).toBe(1);
 expect(counts.agents).toBe(tab==='devices'?1:0);expect(counts.devices).toBe(tab==='devices'?1:0);expect(counts.jobs).toBe(tab==='jobs'?1:0);expect(counts.rolls).toBe(tab==='rolls'?1:0);
});
