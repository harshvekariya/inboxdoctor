import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function getEnv(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

function getEnvBool(key: string, fallback: boolean): boolean {
  const value = process.env[key];
  if (!value) return fallback;
  return value.toLowerCase() === 'true';
}

function getEnvNumber(key: string, fallback: number): number {
  const value = process.env[key];
  if (!value) return fallback;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? fallback : parsed;
}

export const config = {
  port: getEnvNumber('PORT', 5005),
  nodeEnv: getEnv('NODE_ENV', 'development'),
  baseUrl: getEnv('BASE_URL', 'http://localhost:5005'),
  jwt: {
    secret: requireEnv('JWT_SECRET'),
    expiresIn: getEnv('JWT_EXPIRES_IN', '7d'),
  },
  data: {
    store: getEnv('DATA_STORE', 'json') as 'json' | 'memory',
    filePath: getEnv('DATA_FILE_PATH', './data/store.json'),
  },
  llm: {
    provider: getEnv('LLM_PROVIDER', 'openai'),
    openaiApiKey: getEnv('OPENAI_API_KEY', ''),
    model: getEnv('LLM_MODEL', 'gpt-4o-mini'),
  },
  warmup: {
    startHour: getEnvNumber('WARMUP_START_HOUR', 8),
    endHour: getEnvNumber('WARMUP_END_HOUR', 20),
    minGapSeconds: getEnvNumber('WARMUP_MIN_GAP_SECONDS', 120),
    maxGapSeconds: getEnvNumber('WARMUP_MAX_GAP_SECONDS', 900),
  },
  limits: {
    gmailMaxDaily: getEnvNumber('GMAIL_MAX_DAILY', 3),
    outlookMaxDaily: getEnvNumber('OUTLOOK_MAX_DAILY', 5),
    otherMaxDaily: getEnvNumber('OTHER_MAX_DAILY', 4),
  },
  health: {
    minScore: getEnvNumber('HEALTH_MIN_SCORE', 60),
    domainMinAgeDays: getEnvNumber('DOMAIN_MIN_AGE_DAYS', 30),
    rbls: {
      spamhaus: getEnv('RBL_SPAMHAUS', 'zen.spamhaus.org'),
      barracuda: getEnv('RBL_BARRACUDA', 'b.barracudacentral.org'),
      sorbs: getEnv('RBL_SORBS', 'dnsbl.sorbs.net'),
    },
  },
  smtp: {
    host: getEnv('SMTP_HOST', 'smtp.gmail.com'),
    port: getEnvNumber('SMTP_PORT', 587),
    secure: getEnvBool('SMTP_SECURE', false),
    tlsPort: getEnvNumber('SMTP_TLS_PORT', 587), // keep for compatibility
  },
  socket: {
    corsOrigin: getEnv('SOCKET_CORS_ORIGIN', 'http://localhost:3000'),
  },
  logLevel: getEnv('LOG_LEVEL', 'debug'),
  features: {
    enableAiEmail: getEnvBool('ENABLE_AI_EMAIL', true),
    enableHealthCheck: getEnvBool('ENABLE_HEALTH_CHECK', true),
    enableWarmup: getEnvBool('ENABLE_WARMUP', true),
    enableSockets: getEnvBool('ENABLE_SOCKETS', true),
  },
  mailboxes: {
    mail1: {
      firstName: getEnv('MAIL_1_FIRST_NAME', 'Mail'),
      lastName: getEnv('MAIL_1_LAST_NAME', 'One'),
      email: getEnv('MAIL_1_EMAIL', ''),
      password: getEnv('MAIL_1_PASSWORD', ''),
    },
    mail2: {
      firstName: getEnv('MAIL_2_FIRST_NAME', 'Mail'),
      lastName: getEnv('MAIL_2_LAST_NAME', 'Two'),
      email: getEnv('MAIL_2_EMAIL', ''),
      password: getEnv('MAIL_2_PASSWORD', ''),
    },
    mail3: {
      firstName: getEnv('MAIL_3_FIRST_NAME', 'Mail'),
      lastName: getEnv('MAIL_3_LAST_NAME', 'Three'),
      email: getEnv('MAIL_3_EMAIL', ''),
      password: getEnv('MAIL_3_PASSWORD', ''),
    },
  },
  imap: {
    host: getEnv('IMAP_HOST', 'imap.gmail.com'),
    port: getEnvNumber('IMAP_PORT', 993),
    secure: getEnvBool('IMAP_SECURE', true),
  },
} as const;

export type Config = typeof config;
