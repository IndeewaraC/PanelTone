import type { FastifyInstance } from "fastify";
import { SUPPLIER_SYSTEMS } from "@paneltone/shared";

export async function supplierRoutes(app: FastifyInstance) {
  app.get("/", async () => ({
    items: SUPPLIER_SYSTEMS,
    referenceDataStatus: "not_connected",
  }));
}
