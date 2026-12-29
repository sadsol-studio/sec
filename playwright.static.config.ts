import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
export default defineConfig({
  ...base,
  testMatch: ["**/static-deployment.spec.ts","**/plots.spec.ts"],
  use: {...base.use,baseURL:"http://127.0.0.1:4180"},
  webServer: {command:"node scripts/static-preview-test.mjs",url:"http://127.0.0.1:4180/en/home",env:{SADSOL_STATIC_TEST_PORT:"4180"},reuseExistingServer:false},
});
