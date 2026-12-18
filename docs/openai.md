# OpenAI integration

The server-only adapter is `apps/api/src/modules/analysis/openai-reviewer.ts`. It uses the official `openai` TypeScript SDK and the Responses API with multiple inline image inputs, following the [developer quickstart](https://developers.openai.com/api/docs/quickstart) and [vision guide](https://developers.openai.com/api/docs/guides/images-vision).

The default model is configurable through `OPENAI_MODEL=gpt-6.3-astra`, preserving the model requested in the source conversation. The current [official model page](https://developers.openai.com/api/docs/models/gpt-6.3-astra) documents image input and Responses API support. Actual account access still depends on the user's API project.

## Get an API key

1. Sign in at the [OpenAI API platform](https://platform.openai.com/).
2. Select a project or, if you have organization-owner access, create one named `PanelTone`.
3. Check the [API billing overview](https://platform.openai.com/settings/organization/billing/overview). API billing is separate from a ChatGPT subscription. Add a payment method or available API credits as needed.
4. Open the project's [API keys](https://platform.openai.com/api-keys) page and choose **Create new secret key**. Use a name such as `PanelTone local development`. If choosing restricted permissions, allow the Responses requests used by the server; a read-only key cannot generate an assessment.
5. Copy the secret when it is shown and save it locally. The full key is only displayed at creation. You can configure an API-key or project spend limit in the platform where available.

These steps follow OpenAI's [API-key guide](https://help.openai.com/en/articles/4936850-where-do-i-find-my-openai-api-key), [project guide](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform) and [billing guide](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform).

## Add it to PanelTone

Run `npm.cmd run setup` if `.env` is missing, then edit the root `.env` locally:

```dotenv
OPENAI_API_KEY=your-server-side-api-key
OPENAI_MODEL=gpt-6.3-astra
```

Never place that key in a browser variable or a `VITE_*` variable. No key is needed for the starter SPA, health endpoint or tests.

The root `.env` is excluded from Git. Do not put the actual key in `.env.example`, source files or a chat message. Leave the other environment settings in place when editing the two OpenAI settings.

The API reads the repository's root `.env` by default. `PANELTONE_ENV_FILE` can select another file when explicitly needed. Keep actual key values in `.env`; `apps/api/src/config/env.ts` only defines validation and must not contain a key.

The development API watches the root `.env` and restarts when you save it. Production processes must be restarted after changing credentials.

Adding a key configures the internal adapter. The **Analyse panel** button remains inactive until the authenticated analysis endpoint and frontend integration are implemented. Supplier-data connections are separate planned integrations; no supplier API key is required by the current scaffold.

The adapter validates the number and shape of image inputs, requests a text assessment, disables response storage with `store: false`, and bounds request timeout/retries. It is intentionally an internal function until authenticated photo storage and request controls exist. `store: false` is an API setting, not a blanket data-retention guarantee.

No API call was made during project creation. The adapter has been prepared for implementation; live image analysis, output handling and account/model access require later integration testing. AI review must not fabricate supplier formulas or toner weights.
