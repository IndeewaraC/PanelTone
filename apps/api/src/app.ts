import Fastify from "fastify";
import type { ApiHealth } from "@paneltone/shared";
import { supplierRoutes } from "./modules/suppliers/routes.js";

export function buildApp() {
  const app = Fastify({
    logger: { redact: ["req.headers.authorization", "req.headers.cookie"] },
    bodyLimit: 1024 * 1024,
  });

  app.get<{ Reply: ApiHealth }>("/api/health", async () => ({
    status: "ok",
    service: "paneltone-api",
  }));
  app.register(supplierRoutes, { prefix: "/api/suppliers" });

  return app;
}
