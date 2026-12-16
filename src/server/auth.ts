import type http from 'node:http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseEnvConfig {
  url: string;
  publishableKey: string;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name?: string;
}

export interface AuthResolution {
  user: AuthenticatedUser;
  accessToken: string;
  client: SupabaseClient;
}

const ACCESS_COOKIE = 'peepers_at';
const REFRESH_COOKIE = 'peepers_rt';

export function resolveSupabaseEnv(): SupabaseEnvConfig | null {
  const url = (process.env.SUPABASE_URL ?? '').trim();
  const publishableKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ??
    process.env.SUPABASE_ANON_KEY ??
    ''
  ).trim();
  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}

export function createPublicSupabaseClient(env: SupabaseEnvConfig): SupabaseClient {
  return createClient(env.url, env.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });
}

export function createUserSupabaseClient(
  env: SupabaseEnvConfig,
  accessToken: string
): SupabaseClient {
  return createClient(env.url, env.publishableKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });
}

export function parseCookies(req: http.IncomingMessage): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

function isSecureRequest(req: http.IncomingMessage): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') return true;
  if (process.env.RENDER) return true;
  return false;
}

function appendSetCookie(res: http.ServerResponse, cookieStr: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', [cookieStr]);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieStr]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieStr]);
  }
}

export function setAuthCookies(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  accessToken: string,
  refreshToken?: string
): void {
  const secure = isSecureRequest(req) ? '; Secure' : '';
  appendSetCookie(
    res,
    `${ACCESS_COOKIE}=${encodeURIComponent(accessToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=3600${secure}`
  );
  if (refreshToken) {
    appendSetCookie(
      res,
      `${REFRESH_COOKIE}=${encodeURIComponent(refreshToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`
    );
  }
}

export function clearAuthCookies(req: http.IncomingMessage, res: http.ServerResponse): void {
  const secure = isSecureRequest(req) ? '; Secure' : '';
  appendSetCookie(
    res,
    `${ACCESS_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
  );
  appendSetCookie(
    res,
    `${REFRESH_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
  );
}

function extractRequestOrigin(req: http.IncomingMessage): string {
  const host = req.headers['x-forwarded-host'] ?? req.headers.host ?? 'peepers.tech';
  const hostStr = Array.isArray(host) ? host[0] : host;
  const proto = isSecureRequest(req) ? 'https' : 'http';
  return `${proto}://${hostStr}`;
}

export function getAuthRedirectUrl(req: http.IncomingMessage): string {
  return `${extractRequestOrigin(req)}/app`;
}

export async function resolveAuthenticatedSession(
  env: SupabaseEnvConfig,
  req: http.IncomingMessage,
  res: http.ServerResponse
): Promise<AuthResolution | null> {
  const authHeader = req.headers.authorization;
  const cookies = parseCookies(req);
  const bearerToken =
    typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : '';
  const accessToken = bearerToken || cookies[ACCESS_COOKIE] || '';
  const refreshToken = cookies[REFRESH_COOKIE] || '';

  if (!accessToken && !refreshToken) return null;

  const publicClient = createPublicSupabaseClient(env);

  if (accessToken) {
    const { data, error } = await publicClient.auth.getUser(accessToken);
    if (!error && data.user) {
      const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
      return {
        user: {
          id: data.user.id,
          email: data.user.email ?? '',
          name: typeof meta.name === 'string' && meta.name.trim() ? meta.name.trim() : undefined
        },
        accessToken,
        client: createUserSupabaseClient(env, accessToken)
      };
    }
  }

  if (refreshToken) {
    const { data, error } = await publicClient.auth.refreshSession({
      refresh_token: refreshToken
    });
    if (!error && data.session && data.user) {
      setAuthCookies(req, res, data.session.access_token, data.session.refresh_token);
      const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
      return {
        user: {
          id: data.user.id,
          email: data.user.email ?? '',
          name: typeof meta.name === 'string' && meta.name.trim() ? meta.name.trim() : undefined
        },
        accessToken: data.session.access_token,
        client: createUserSupabaseClient(env, data.session.access_token)
      };
    }
    clearAuthCookies(req, res);
  }

  return null;
}
