import Fastify from "fastify";
import type { ApiHealth } from "./shared.js";
import { supplierRoutes } from "./modules/suppliers/routes.js";
import { analysisRoutes } from "./modules/analysis/routes.js";
import type { AnalysisOptions } from "./modules/analysis/routes.js";

export function buildApp(options: AnalysisOptions = {}) {
  const app = Fastify({
    logger: { redact: ["req.headers.authorization", "req.headers.cookie"] },
    bodyLimit: 1024 * 1024,
  });

  app.get<{ Reply: ApiHealth }>("/api/health", async () => ({
    status: "ok",
    service: "paneltone-api",
  }));
  app.register(supplierRoutes, { prefix: "/api/suppliers" });
  app.register(analysisRoutes, { ...options, prefix: "/api/analysis" });

  return app;
}
