# PanelTone

Automotive paint-matching SPA scaffold based on the [shared PanelTone project conversation](https://chatgpt.com/share/6b2495a3-5b60-83e8-8deb-aad465f7968d).

The workspace uses React + Vite for the responsive SPA, Fastify for the server, shared TypeScript/Zod contracts, and a PostgreSQL schema. It includes local photograph previews and a working local-only OpenAI photo-review workflow. Authentication, shared persistence, calibrated colour matching and supplier formula imports are planned modules.

## Hosted workspace

Vercel builds the web app from the repository root using `vercel.json`. The hosted workspace supports work-order drafts, photo previews, paint-system selection and the manual colour preview. AI photo review runs in the local workspace.

To save a work order, enter its number and vehicle details, choose a paint system and add 3–8 photos. **Save work order** downloads a JSON file that contains the photographs and version history. Open your latest file with **Open work-order JSON** to resume. Use **Version history** to reopen an earlier snapshot and **Save new version** to append changes without replacing the previous version. The file is stored on your device.

## Start locally

Requirements: Node.js 22.12 or later and npm 10 or later. Docker is optional for the database scaffold.

```powershell
npm.cmd install
npm.cmd run setup
npm.cmd run dev
```

Open **http://localhost:5173**. The API runs on **http://127.0.0.1:3001/api/health**. On other operating systems, use `npm` in place of `npm.cmd`. The `.cmd` form also works when PowerShell disables `npm.ps1`.

Dependencies are installed once at the repository root. The frontend, API and shared contracts use local source/build paths, so installation does not require npm workspace directory links. See the [local environment notes](docs/local-environment.md).

`setup` creates a root `.env` without overwriting an existing file. The SPA and health API run without database or OpenAI credentials. The OpenAI adapter reads `OPENAI_API_KEY` and configurable `OPENAI_MODEL` on the server; the AI review route is available to the local UI.

## Structure

```text
PanelTone/
├── apps/
│   ├── web/                       React SPA
│   │   └── src/
│   │       ├── app/               App composition
│   │       ├── components/layout/ Shared page shell
│   │       ├── features/
│   │       │   ├── vehicles/      Year, brand and model inputs
│   │       │   ├── work-orders/   Draft work-order screen
│   │       │   ├── photos/        Camera/file intake and local previews
│   │       │   └── paint-matching/Temporary colour preview
│   │       ├── lib/               API client functions
│   │       └── styles/            Responsive styles
│   └── api/                       Fastify API
│       └── src/
│           ├── config/            Server-only environment parsing
│           ├── database/migrations/
│           └── modules/
│               ├── auth/          Login and session implementation boundary
│               ├── work-orders/   Versioning and ownership boundary
│               ├── photos/        Upload/storage boundary
│               ├── analysis/      OpenAI photograph review adapter
│               ├── paint-matching/CIELAB/reference matching boundary
│               ├── mixing/        Verified formula/weight boundary
│               └── suppliers/     Catalog route and import boundary
├── packages/shared/               Shared validation and domain types
├── infra/docker/                  Optional local PostgreSQL
├── scripts/                       Non-destructive environment setup
└── docs/                          Requirements, architecture and next steps
```

## Commands

| Command                 | Purpose                                                        |
| ----------------------- | -------------------------------------------------------------- |
| `npm.cmd run dev`       | Build shared contracts and start all development processes     |
| `npm.cmd run build`     | Build shared contracts, API and SPA                            |
| `npm.cmd run typecheck` | Check workspace TypeScript                                     |
| `npm.cmd test`          | Validate photo/version contracts and API routing               |
| `npm.cmd run format`    | Format source and documentation                                |
| `npm.cmd run check`     | Run type checks, tests, production build and formatting checks |
| `npm.cmd run db:up`     | Start optional local PostgreSQL after environment setup        |
| `npm.cmd run db:down`   | Stop PostgreSQL while preserving its data volume               |

The database's first startup applies `apps/api/src/database/migrations/001_initial.sql` to an empty volume. Existing volumes do not automatically apply later migrations. No runtime database repository is wired yet.

## Implementation guide

- [Requirements and current status](docs/requirements.md)
- [Architecture and data model](docs/architecture.md)
- [OpenAI integration](docs/openai.md)
- [Implementation sequence](docs/roadmap.md)

To test AI review, set `OPENAI_API_KEY` in `.env`, enter a work-order number and vehicle details, add 3–8 photos, then click **Analyse panel**. The browser resizes copies before sending them through the server to OpenAI. API usage is billed to your API project. Review results appear in the same page; save a work-order JSON file if you want to keep the draft, images and review.

The AI routes are restricted to loopback addresses and local browser origins. They are for local testing until application authentication is implemented. The supplier entries are names only. No licensed colour charts, paint codes or chemical formulas are bundled. The manual swatch is temporary browser state, separate from the AI photo assessment.
