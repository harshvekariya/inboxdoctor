import dns from 'dns/promises';
import net from 'net';
import { config } from '../config/env';
import { HealthSnapshot } from '../models/mailbox.model';

export interface HealthCheckResult extends HealthSnapshot {
  issues: string[];
  score: number;
}

// ─── Individual Checks ────────────────────────────────────────────────────────

async function checkSPF(domain: string): Promise<boolean> {
  try {
    const records = await dns.resolveTxt(domain);
    return records.some((r) => r.join('').startsWith('v=spf1'));
  } catch {
    return false;
  }
}

async function checkDKIM(domain: string): Promise<boolean> {
  const selectors = ['default', 'google', 'mail', 'k1', 'dkim'];
  for (const selector of selectors) {
    try {
      const records = await dns.resolveTxt(`${selector}._domainkey.${domain}`);
      if (records.some((r) => r.join('').includes('v=DKIM1'))) return true;
    } catch {
      // selector not found, try next
    }
  }
  return false;
}

async function checkDMARC(domain: string): Promise<boolean> {
  try {
    const records = await dns.resolveTxt(`_dmarc.${domain}`);
    return records.some((r) => r.join('').startsWith('v=DMARC1'));
  } catch {
    return false;
  }
}

async function checkMX(domain: string): Promise<boolean> {
  try {
    const mx = await dns.resolveMx(domain);
    return mx.length > 0;
  } catch {
    return false;
  }
}

async function checkDomainBlacklist(domain: string): Promise<boolean> {
  const rbls = [
    config.health.rbls.spamhaus,
    config.health.rbls.barracuda,
    config.health.rbls.sorbs,
  ];

  const results = await Promise.allSettled(
    rbls.map(async (rbl) => {
      try {
        await dns.resolve4(`${domain}.${rbl}`);
        return true; // found → blacklisted
      } catch {
        return false;
      }
    }),
  );

  return results.some(
    (r) => r.status === 'fulfilled' && r.value === true,
  );
}

async function checkIPBlacklist(domain: string): Promise<boolean> {
  try {
    const ips = await dns.resolve4(domain);
    if (ips.length === 0) return false;

    const ip = ips[0];
    const reversed = ip.split('.').reverse().join('.');
    const rbls = [
      config.health.rbls.spamhaus,
      config.health.rbls.barracuda,
      config.health.rbls.sorbs,
    ];

    const results = await Promise.allSettled(
      rbls.map(async (rbl) => {
        try {
          await dns.resolve4(`${reversed}.${rbl}`);
          return true; // found → blacklisted
        } catch {
          return false;
        }
      }),
    );

    return results.some(
      (r) => r.status === 'fulfilled' && r.value === true,
    );
  } catch {
    return false;
  }
}

async function checkTLS(domain: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection(
      { host: domain, port: config.smtp.tlsPort, timeout: 5000 },
      () => {
        socket.destroy();
        resolve(true);
      },
    );
    socket.on('error', () => resolve(false));
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function checkDomainAge(domain: string): Promise<boolean> {
  try {
    // Use RDAP lookup for domain age
    const response = await fetch(`https://rdap.org/domain/${domain}`);
    if (!response.ok) return true; // assume OK if lookup fails

    const json = (await response.json()) as {
      events?: Array<{ eventAction: string; eventDate: string }>;
    };

    const registered = json.events?.find(
      (e) => e.eventAction === 'registration',
    );
    if (!registered) return true;

    const regDate = new Date(registered.eventDate);
    const ageMs = Date.now() - regDate.getTime();
    const ageDays = ageMs / (1000 * 60 * 60 * 24);
    return ageDays >= config.health.domainMinAgeDays;
  } catch {
    return true; // if lookup fails, don't penalize
  }
}

// ─── Score Calculation ────────────────────────────────────────────────────────

function calculateScore(checks: Omit<HealthSnapshot, 'checkedAt' | 'score'>): number {
  let score = 100;
  const penalties: Array<[keyof typeof checks, number]> = [
    ['spf', 15],
    ['dkim', 15],
    ['dmarc', 15],
    ['mx', 20],
    ['tlsEnabled', 10],
    ['domainAgeOk', 10],
  ];

  for (const [key, penalty] of penalties) {
    if (!checks[key]) score -= penalty;
  }
  if (checks.domainBlacklisted) score -= 10;
  if (checks.ipBlacklisted) score -= 5;

  return Math.max(0, score);
}

// ─── Main Health Check ────────────────────────────────────────────────────────

export async function runHealthCheck(email: string): Promise<HealthCheckResult> {
  const domain = email.split('@')[1];
  if (!domain) {
    throw new Error(`Invalid email address: ${email}`);
  }

  // Run all 8 checks concurrently
  const [
    spf,
    dkim,
    dmarc,
    mx,
    domainBlacklisted,
    ipBlacklisted,
    tlsEnabled,
    domainAgeOk,
  ] = await Promise.all([
    checkSPF(domain),
    checkDKIM(domain),
    checkDMARC(domain),
    checkMX(domain),
    checkDomainBlacklist(domain),
    checkIPBlacklist(domain),
    checkTLS(domain),
    checkDomainAge(domain),
  ]);

  const checks = {
    spf,
    dkim,
    dmarc,
    mx,
    domainBlacklisted,
    ipBlacklisted,
    tlsEnabled,
    domainAgeOk,
  };

  const score = calculateScore(checks);
  const checkedAt = new Date().toISOString();

  const issues: string[] = [];
  if (!spf) issues.push('SPF record missing');
  if (!dkim) issues.push('DKIM not configured');
  if (!dmarc) issues.push('DMARC policy missing');
  if (!mx) issues.push('MX records missing');
  if (!tlsEnabled) issues.push('TLS/STARTTLS not available');
  if (!domainAgeOk) issues.push(`Domain younger than ${config.health.domainMinAgeDays} days`);
  if (domainBlacklisted) issues.push('Domain found in RBL blacklist');
  if (ipBlacklisted) issues.push('IP found in RBL blacklist');

  return { ...checks, score, checkedAt, issues };
}
