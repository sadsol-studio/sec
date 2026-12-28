import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

const server = Array.isArray(base.webServer) ? base.webServer[0] : base.webServer;
if (!server) throw new Error("Missing Playwright web server configuration");
export default defineConfig({
  ...base,
  use: {...base.use, baseURL:"http://127.0.0.1:4174"},
  webServer: {
    ...server,
    command:"npm run start",
    url:"http://127.0.0.1:4174",
    env:{...server.env, PORT:"4174", HOST:"127.0.0.1"},
    reuseExistingServer:false,
  },
});
