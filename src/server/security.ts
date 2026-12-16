import type http from 'node:http';

export function getClientIp(req: http.IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket.remoteAddress ?? 'unknown';
}

export function applySecurityHeaders(res: http.ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSec: number;
}

export class SlidingWindowLimiter {
  private readonly buckets = new Map<string, number[]>();
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private lastPrune = Date.now();

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = Math.max(1, maxRequests);
    this.windowMs = Math.max(1000, windowMs);
  }

  check(key: string): RateLimitDecision {
    const now = Date.now();
    this.maybePrune(now);
    const cutoff = now - this.windowMs;
    const prev = (this.buckets.get(key) ?? []).filter((ts) => ts > cutoff);

    if (prev.length >= this.maxRequests) {
      const oldest = prev[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.buckets.set(key, prev);
      return {
        allowed: false,
        remaining: 0,
        limit: this.maxRequests,
        retryAfterSec
      };
    }

    prev.push(now);
    this.buckets.set(key, prev);
    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - prev.length),
      limit: this.maxRequests,
      retryAfterSec: 0
    };
  }

  private maybePrune(now: number): void {
    if (now - this.lastPrune < 60_000) return;
    this.lastPrune = now;
    const cutoff = now - this.windowMs;
    for (const [key, timestamps] of this.buckets.entries()) {
      const valid = timestamps.filter((ts) => ts > cutoff);
      if (valid.length === 0) {
        this.buckets.delete(key);
      } else {
        this.buckets.set(key, valid);
      }
    }
  }
}

export interface ExaQuotaStatus {
  allowed: boolean;
  usedToday: number;
  dailyLimit: number;
  remainingToday: number;
  globalUsedToday: number;
  globalDailyLimit: number;
  reason?: string;
}

export class ExaQuotaTracker {
  private readonly userDailyLimit: number;
  private readonly globalDailyLimit: number;
  private currentDay = this.utcDay();
  private globalUsed = 0;
  private readonly perKeyUsed = new Map<string, number>();

  constructor(options?: { userDailyLimit?: number; globalDailyLimit?: number }) {
    const envUser = Number(process.env.EXA_DAILY_USER_LIMIT);
    const envGlobal = Number(process.env.EXA_DAILY_GLOBAL_LIMIT);
    this.userDailyLimit =
      options?.userDailyLimit ?? (Number.isFinite(envUser) && envUser > 0 ? Math.floor(envUser) : 3);
    this.globalDailyLimit =
      options?.globalDailyLimit ??
      (Number.isFinite(envGlobal) && envGlobal > 0 ? Math.floor(envGlobal) : 50);
  }

  private utcDay(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private rollDayIfNeeded(): void {
    const today = this.utcDay();
    if (today !== this.currentDay) {
      this.currentDay = today;
      this.globalUsed = 0;
      this.perKeyUsed.clear();
    }
  }

  inspect(key: string, persistedUserCount = 0): ExaQuotaStatus {
    this.rollDayIfNeeded();
    const usedToday = Math.max(this.perKeyUsed.get(key) ?? 0, persistedUserCount);
    const remainingToday = Math.max(0, this.userDailyLimit - usedToday);

    if (usedToday >= this.userDailyLimit) {
      return {
        allowed: false,
        usedToday,
        dailyLimit: this.userDailyLimit,
        remainingToday: 0,
        globalUsedToday: this.globalUsed,
        globalDailyLimit: this.globalDailyLimit,
        reason: `Daily Exa AI limit reached (${this.userDailyLimit}/day). Free sources (Local businesses, HN, Reddit, GitHub) still work unlimited.`
      };
    }

    if (this.globalUsed >= this.globalDailyLimit) {
      return {
        allowed: false,
        usedToday,
        dailyLimit: this.userDailyLimit,
        remainingToday,
        globalUsedToday: this.globalUsed,
        globalDailyLimit: this.globalDailyLimit,
        reason: 'Global daily Exa AI budget reached for today — free sources still work unlimited, or self-host with your own EXA_API_KEY.'
      };
    }

    return {
      allowed: true,
      usedToday,
      dailyLimit: this.userDailyLimit,
      remainingToday,
      globalUsedToday: this.globalUsed,
      globalDailyLimit: this.globalDailyLimit
    };
  }

  consume(key: string, persistedUserCount = 0): ExaQuotaStatus {
    const status = this.inspect(key, persistedUserCount);
    if (!status.allowed) return status;
    const nextUser = status.usedToday + 1;
    this.perKeyUsed.set(key, nextUser);
    this.globalUsed += 1;
    return {
      allowed: true,
      usedToday: nextUser,
      dailyLimit: this.userDailyLimit,
      remainingToday: Math.max(0, this.userDailyLimit - nextUser),
      globalUsedToday: this.globalUsed,
      globalDailyLimit: this.globalDailyLimit
    };
  }
}
