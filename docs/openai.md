# OpenAI integration

The server-only adapter is `apps/api/src/modules/analysis/openai-reviewer.ts`. It uses the official `openai` TypeScript SDK and the Responses API with multiple inline image inputs, following the [developer quickstart](https://developers.openai.com/api/docs/quickstart) and [vision guide](https://developers.openai.com/api/docs/guides/images-vision).

The default model is configurable through `OPENAI_MODEL=gpt-6.3-astra`, preserving the model requested in the source conversation. The current [official model page](https://developers.openai.com/api/docs/models/gpt-6.3-astra) documents image input and Responses API support. Actual account access still depends on the user's API project.

Run `npm.cmd run setup`, then edit the root `.env` when ready to enable an integration:

```dotenv
OPENAI_API_KEY=your-server-side-api-key
OPENAI_MODEL=gpt-6.3-astra
```

Never place that key in a browser variable or a `VITE_*` variable. No key is needed for the starter SPA, health endpoint or tests.

The adapter validates the number and shape of image inputs, requests a text assessment, disables response storage with `store: false`, and bounds request timeout/retries. It is intentionally an internal function until authenticated photo storage and request controls exist. `store: false` is an API setting, not a blanket data-retention guarantee.

No API call was made during project creation. The adapter has been prepared for implementation; live image analysis, output handling and account/model access require later integration testing. AI review must not fabricate supplier formulas or toner weights.
