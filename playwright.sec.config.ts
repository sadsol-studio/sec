import {defineConfig} from '@playwright/test';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
export default defineConfig({outputDir:'test-results/sec-browser',testDir:'tests',testMatch:['sec-ui.spec.ts','sec-practicum.spec.ts','onboarding.spec.ts','roadmap.spec.ts','sec-progress.spec.ts','statistics.spec.ts'],use:{baseURL:'http://127.0.0.1:4188',launchOptions:process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}},webServer:{command:'npm run dev -- --host 127.0.0.1 --port 4188 --strictPort',url:'http://127.0.0.1:4188',env:{SADSOL_DATABASE_PATH:join(mkdtempSync(join(tmpdir(),'sec-test-')),'learning.sqlite'),VITE_PRIVATE_DEMO:'1'},reuseExistingServer:false}});
