# Work orders module

Add `routes.ts`, `service.ts` and `repository.ts` here when implementing persistence.

- Generate the work-order UUID on the server.
- Keep the editable workshop work-order number separate from that UUID. The SPA currently edits this reference in memory; add it to the persistence contract and schema when implementing saves.
- Create immutable numbered snapshots with vehicle details, supplier choice and 3–8 distinct owned photo IDs.
- Validate requests with `workOrderVersionSchema` from `@paneltone/shared`.
- Allocate version numbers in a transaction with a lock on the parent order. The database unique constraint is the final duplicate guard.
- Check ownership on every read and write; never trust a user ID from a request body.
- Keep temporary preview colours out of save payloads and stored analysis.

No repository or save endpoint is connected in this scaffold.
