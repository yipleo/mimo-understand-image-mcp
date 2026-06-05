import { z } from "zod";
import type { MimoConfig } from "./mimo-client.js";

const DEFAULT_API_HOST = "https://api.xiaomimimo.com";
const DEFAULT_MODEL = "mimo-v2.5";

const ConfigSchema = z.object({
  apiKey: z.string().min(1),
  apiHost: z.string().url(),
  model: z.string().min(1)
});

export function loadMimoConfig(env: NodeJS.ProcessEnv = process.env): MimoConfig {
  const parsed = ConfigSchema.safeParse({
    apiKey: env.MIMO_API_KEY,
    apiHost: env.MIMO_API_HOST ?? DEFAULT_API_HOST,
    model: env.MIMO_MODEL ?? DEFAULT_MODEL
  });

  if (!parsed.success) {
    throw new Error(
      "Missing or invalid Mimo configuration. Set MIMO_API_KEY, and optionally MIMO_API_HOST and MIMO_MODEL."
    );
  }

  return parsed.data;
}
