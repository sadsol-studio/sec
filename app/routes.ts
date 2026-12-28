import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home-redirect.ts"),
  route("api/auth/*", "account/auth-route.ts"),
  route("api/account/progress", "account/progress-route.ts"),
  route("runtime/pyodide/0.29.3/:asset", "practice/assets-route.ts"),
  route("*", "routes/workspace.tsx"),
] satisfies RouteConfig;
