# Implementation sequence

1. **Authentication and ownership:** implement user registration/login, password hashing, session cookies, throttling, CSRF controls and owner checks. Test unauthorized and cross-user access.
2. **Work-order persistence:** connect PostgreSQL, generate work-order UIDs, allocate versions under a transaction, and expose history. Test concurrent version creation and snapshot integrity.
3. **Photo storage:** implement authenticated uploads, validate file contents and dimensions, remove unnecessary metadata, and use private storage. Validate physical-device camera behavior.
4. **Supplier reference data:** secure authorized chart/formula sources, implement provenance-aware imports, and validate regional availability and formula revisions.
5. **Measured colour pipeline:** implement calibrated sampling, CIELAB conversion and CIEDE2000 ranking with reference fixtures. Measure performance on known paint panels.
6. **Production AI assessment:** build on the local photo-review workflow by adding authenticated photo access, structured output and account-level usage controls. The local route already validates input, bounds requests, sanitizes errors and has mocked API tests.
7. **Mixing and preview:** calculate weights only from verified formulas, show uncertainty and source revisions, and add temporary AI-assisted previews without persisting swatches.
8. **Production readiness:** configure HTTPS, secrets, migrations, backups and observability; verify responsive layouts, accessibility and end-to-end workflows.

Video assessment can follow a validated photo workflow. This sequence is a development plan; these features are not claimed as complete by the scaffold.
