# Image assessment module

`openai-reviewer.ts` is a server-only Responses API adapter for reviewing 3–8 photographs with the configured OpenAI model. `routes.ts` exposes a local-only testing workflow at `POST /api/analysis`, with readiness at `GET /api/analysis/status`. The SPA resizes photos and displays the returned assessment.

Requests require loopback addresses, local hostnames and allowed local browser origins. Inputs are validated, MIME signatures checked and overlapping reviews rejected. Upstream errors are mapped to actionable messages without returning or logging credentials, photos or raw provider errors. Tests inject a reviewer to avoid making paid calls.

This is a local development workflow. Application authentication, private image persistence, calibrated paint-code matching and verified supplier formulas are still pending.
