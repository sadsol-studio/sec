import { defineConfig } from "@playwright/test";
import base from "./playwright.static.config";
export default defineConfig({
 ...base,
 testMatch: ["**/private-runtime.spec.ts"],
 webServer:{command:"node scripts/static-preview-test.mjs",url:"http://127.0.0.1:4180/en/home",env:{SADSOL_STATIC_TEST_PORT:"4180",SADSOL_STATIC_TEST_PRIVATE_ASSETS:"1"},reuseExistingServer:false},
});
