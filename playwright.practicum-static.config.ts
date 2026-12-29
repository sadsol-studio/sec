import {defineConfig} from '@playwright/test';
import base from './playwright.sec.static.config';
export default defineConfig({...base,testMatch:['final-practicum-mobile.spec.ts','review-lab.spec.ts','review-bank.spec.ts','practicum-verifier.spec.ts','sec-practicum.spec.ts','sec-progress.spec.ts','sec-ui.spec.ts'],timeout:90000,webServer:{...base.webServer!,env:{SADSOL_STATIC_TEST_PORT:'4189',SADSOL_STATIC_TEST_PRIVATE_ASSETS:'1'}}});
