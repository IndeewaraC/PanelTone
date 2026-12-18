# Local environment notes

The current `E:\Indeewara\Projects\PanelTone` drive refused npm workspace directory links with `EISDIR`. A PowerShell junction attempt also returned `Incorrect function`. This prevented dependency installation on that drive.

The same workspace installed successfully in a temporary directory on the system drive. TypeScript checks, all five tests, production builds and formatting checks passed there. The checked source and generated lockfile were copied back to the requested workspace. The incomplete dependency installation on E: was removed.

To run the project if the link error persists, copy it to a local directory that supports directory links, then run the README setup commands. Keep the original source folders, workspace declarations and lockfile together.

The current system-drive development process reads `E:\Indeewara\Projects\PanelTone\.env` through the `PANELTONE_ENV_FILE` environment variable. Edit that workspace file for OpenAI settings and restart the API afterward. A normal checkout continues to use its own root `.env` without this override.

The optional PostgreSQL schema was not applied because Docker and `psql` were not available in this environment. No live OpenAI request, supplier connection, physical-device camera test or browser rendering test was performed.
