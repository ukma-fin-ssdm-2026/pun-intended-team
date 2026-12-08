// Written with the help of Claude
import { existsSync } from 'node:fs';

// Local settings; variables already set in the environment win.
if (existsSync('.env')) {
  process.loadEnvFile();
}

/**
 * Read at startup like the database limits (REL-01): an unset or empty variable takes its default, anything
 * but a whole number from `min` to `max` stops the start.
 */
function readInteger(name: string, fallback: number, min: number, max = Number.MAX_SAFE_INTEGER): number {
  const value = process.env[name];
  if (value === undefined || value === '') {
    return fallback;
  }
  if (!/^[1-9]\d*$/.test(value)) {
    throw new Error(`${name} must be a whole number of at least ${min}, got "${value}"`);
  }
  if (Number(value) < min || Number(value) > max) {
    throw new Error(`${name} must be a whole number from ${min} to ${max}, got "${value}"`);
  }
  return Number(value);
}

function readVersion(name: string, fallback: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    return fallback;
  }
  if (!/^\d+\.\d+\.\d+$/.test(value)) {
    throw new Error(`${name} must be a version such as 1.2.0, got "${value}"`);
  }
  return value;
}

// Single place for the port: both the server and the generated spec use it.
export const DEFAULT_PORT = 4100;

export const port = readInteger('PORT', DEFAULT_PORT, 1, 65535);

export const isProduction = process.env.NODE_ENV === 'production';

export const serveSwaggerUi = process.env.SWAGGER_UI === 'true' || !isProduction;

// The oldest phone app build the API still serves (FR-033); an older one shows "Час оновитися". While the app is in
// development, the default is the latest release: raise it with each one.
export const minimumAppVersion = readVersion('MIN_APP_VERSION', '1.3.0');

// Requests per minute per IP to each public sign-in and code endpoint (SEC-007, TM-08).
export const authRateLimitPerMinute = readInteger('AUTH_RATE_LIMIT_PER_MINUTE', 20, 1);

// Requests per minute to all endpoints but /health together: per guest or account, and per IP as a backstop for the
// many users behind one address (SEC-007, catalog-access.md, rule 4).
export const tokenRateLimitPerMinute = readInteger('TOKEN_RATE_LIMIT_PER_MINUTE', 100, 1);
export const ipRateLimitPerMinute = readInteger('IP_RATE_LIMIT_PER_MINUTE', 1000, 1);

// Requests per minute per account to GET /places/reverse; the app asks at most once per 600 ms pause of the map.
export const placeLookupRateLimitPerMinute = readInteger('PLACE_LOOKUP_RATE_LIMIT_PER_MINUTE', 30, 1);

// Requests per minute per account to GET /places/search, counted apart from reverse; the app asks once per 400 ms
// pause in typing, and the Nominatim queue serves 30 a minute for the whole server anyway.
export const placeSearchRateLimitPerMinute = readInteger('PLACE_SEARCH_RATE_LIMIT_PER_MINUTE', 30, 1);

// The proxy whose X-Forwarded-For the per-IP limits trust: a hop count, or Express's addresses and
// subnets (`loopback`, `uniquelocal`, CIDRs). Unset trusts none.
export const trustProxy = parseTrustProxy(process.env.TRUST_PROXY);

function parseTrustProxy(value: string | undefined): number | string | undefined {
  if (!value) {
    return undefined;
  }
  if (value === 'true') {
    throw new Error('TRUST_PROXY=true would let any client pick its own IP: set the proxy address or hop count');
  }
  return /^\d+$/.test(value) ? Number(value) : value;
}

export const corsOrigins = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin !== '');
