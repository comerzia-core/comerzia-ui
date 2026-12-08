import { defineConfig } from '@playwright/test';
export default defineConfig({testDir:'./tests/hardware-manual',testMatch:'**/*.spec.mjs',timeout:30000,workers:1,
 use:{channel:process.env.PLAYWRIGHT_BROWSER_CHANNEL || 'msedge',headless:true,ignoreHTTPSErrors:true,baseURL:'https://localhost:5216'},
 webServer:{command:'npm run dev -- --host 127.0.0.1 --port 5216 --strictPort',url:'https://localhost:5216/tests/hardware-manual/index.html',ignoreHTTPSErrors:true,reuseExistingServer:false}});
