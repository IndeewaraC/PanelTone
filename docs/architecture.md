# Architecture

```mermaid
flowchart LR
  UI[React SPA] --> API[Fastify API]
  Shared[Shared contracts] --> UI
  Shared --> API
  API -. authenticated workflows to implement .-> DB[(PostgreSQL)]
  API -. private uploads to implement .-> Files[Object storage]
  API -. internal adapter, no route yet .-> AI[OpenAI Responses API]
  Data[Authorized OEM and supplier data] -. import to implement .-> DB
```

The only mounted routes are `GET /api/health` and `GET /api/suppliers/`. No write, authentication, upload or analysis endpoints are exposed. The Vite development proxy forwards `/api` to localhost port 3001. A production host must serve the SPA and forward `/api` to the server; deployment is outside this scaffold.

All external dependencies are installed at the repository root. Vite and TypeScript resolve `@paneltone/shared` directly to the shared source. The API imports the shared build through `src/shared.ts`; root scripts build those contracts before starting or checking the API. This avoids directory links on filesystems that do not support npm workspaces.

## Module boundaries

Frontend feature folders own their components and future hooks. Keep reusable layout in `components/` and HTTP calls in `lib/`. Add frontend `auth`, `mixing` and `suppliers` feature folders when those screens have actual implementations.

Backend modules should grow into `routes.ts` for transport, `service.ts` for business rules and `repository.ts` for persistence. The module README files specify the responsibilities still to implement. Keep browser-only types and server secrets out of `packages/shared`.

## Data model

- `app_users` owns work orders. Usernames have a case-insensitive unique index.
- `user_sessions` stores hashes of session tokens with expiry timestamps.
- `work_orders.id` is the unique work-order UID.
- `work_order_versions` snapshots vehicle and supplier selections. `UNIQUE(work_order_id, version)` prevents duplicate version numbers.
- `photos` stores private object keys and version associations, with a maximum ordinal of eight. A future atomic save operation must enforce the minimum of three and verify ownership.
- `paint_references` stores sourced colour data and CIELAB measurements.
- `supplier_formulas` and `formula_toners` retain supplier revisions, verification and relative toner parts.

The initial SQL is a schema scaffold, not an implemented repository. The SPA currently keeps all inputs and photos in memory. Changing or closing the tab clears them. Preview swatches have no dedicated persistence field and must remain excluded from future analysis JSON.

## Planned analysis flow

1. Authenticate the user and validate photo uploads.
2. Review photo quality using the internal OpenAI adapter.
3. Sample controlled panel regions and calculate colour measurements.
4. Rank authorized OEM/reference records by vehicle context and colour distance.
5. Resolve a verified supplier formula for a selected candidate.
6. Scale toner parts to the requested mass.
7. Atomically save a numbered work-order snapshot and its photo references.

A displayed colour is an approximation. Paint prediction and physical formulation validation require measured reference data and real-world testing.
