# Image assessment module

`openai-reviewer.ts` is a server-only Responses API adapter for reviewing 3–8 photographs with the configured OpenAI model. It is not exposed as an HTTP endpoint. It does not predict paint codes or generate chemical formulas.

Before wiring it into the SPA, implement authentication, validated upload retrieval, cost limits, structured assessment output, error handling and integration tests. A live API call has not been made as part of scaffolding.
