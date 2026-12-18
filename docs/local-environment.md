# Local environment notes

An earlier npm workspace setup required directory links, which this E: drive refused with `EISDIR`. Dependencies are now installed once at the repository root. Shared code uses source/build paths, so the project can run directly in `E:\Indeewara\Projects\PanelTone` without directory links or a temporary system-drive copy.

Run these commands from the project root:

```powershell
npm.cmd install
npm.cmd run setup
npm.cmd run dev
```

The server reads the root `.env`. Store the OpenAI key on the `OPENAI_API_KEY=` line there. `env.ts` defines the configuration schema and should not contain credentials. The setup command keeps an existing `.env` intact. PowerShell users can use `npm.cmd` when their execution policy blocks `npm.ps1`.

While `npm.cmd run dev` is running, saving the root `.env` restarts the API automatically.

The local AI review does not require PostgreSQL. After entering a work-order number, vehicle details and 3–8 photos, use **Analyse panel** to test OpenAI. PostgreSQL persistence, application authentication and supplier connections remain pending.
