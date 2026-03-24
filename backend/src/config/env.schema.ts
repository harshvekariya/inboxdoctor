import { z } from 'zod';

/**
 * Validates backend deployment configuration strictly BEFORE runtime startup.
 * Step 22 implementation ensuring "Fail-Fast" behavior against malformed secrets.
 */
export const envSchema = z.object({
  PORT: z.string().regex(/^\d+$/).optional(), // Defaults defined in getter
  NODE_ENV: z.enum(['development', 'production', 'test']).optional(),
  BASE_URL: z.string().url('BASE_URL must be a valid HTTP address').optional(),
  JWT_SECRET: z.string().min(12, 'JWT_SECRET is critically short and poses a security risk'),
  JWT_EXPIRES_IN: z.string().optional(),
  LLM_PROVIDER: z.enum(['openai', 'gemini']).optional(),
  DATA_STORE: z.enum(['json', 'memory']).optional(),
  OPENAI_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
});

export function validateEnv(envData: NodeJS.ProcessEnv): void {
  const result = envSchema.safeParse(envData);
  
  if (!result.success) {
    console.error('\n❌ [CRIT] Invalid Environment Initial Configuration Settings Detected:\n');
    console.error(JSON.stringify(result.error.flatten().fieldErrors, null, 2));
    console.error('\nShutting down processes gracefully to prevent corruption.\n');
    process.exit(1);
  }
}
