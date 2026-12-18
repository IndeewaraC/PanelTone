import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { z } from "zod";

const environmentSchema = z.object({
  API_HOST: z.string().default("127.0.0.1"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DATABASE_URL: z.string().default(""),
  OPENAI_API_KEY: z.string().trim().default(""),
  OPENAI_MODEL: z.string().min(1).default("gpt-6.3-astra"),
});

export function readServerConfig() {
  const environmentFile =
    process.env.PANELTONE_ENV_FILE ?? fileURLToPath(new URL("../../../../.env", import.meta.url));
  config({ path: environmentFile, quiet: true });
  return environmentSchema.parse(process.env);
}
