// Written with the help of Claude
import { ARTWIZARD_API_URL } from './artwizard-event-provider.ts';
import { KARABAS_BASE_URL } from './karabas-event-provider.ts';
import { NOMINATIM_BASE_URL } from '../geocoding/nominatim-geocoder.ts';

export interface ImportSettings {
  userAgent: string;
  /** Least time between two requests to one ticket site; robots.txt of Karabas asks for 1 s. */
  intervalMs: number;
  /**
   * Least time between two requests to Nominatim from one process. Its policy allows 1 a second for the whole app, and
   * the API's place picker and the import's geocoder are two processes on one address, so each takes half: 2 s.
   */
  nominatimIntervalMs: number;
  /** The key ArtWizard gave us for its events API; empty when unset, and then the ArtWizard run fails. */
  artWizardApiKey: string;
  artWizardApiUrl: string;
  karabasBaseUrl: string;
  nominatimBaseUrl: string;
  now: () => Date;
}

const DEFAULT_USER_AGENT = 'NearbyImport/1.0 (+https://github.com/ukma-fin-ssdm-2026/pun-intended-team)';
const DEFAULT_INTERVAL_MS = 1000;
const DEFAULT_NOMINATIM_INTERVAL_MS = 2000;

/**
 * The settings of the import and of the API's Nominatim lookups beyond the database. Only `IMPORT_USER_AGENT` and
 * `ARTWIZARD_API_KEY` are meant for deployments, and `NOMINATIM_REQUEST_INTERVAL_MS` if one of the two processes does
 * not run; the base URLs, `IMPORT_REQUEST_INTERVAL_MS` and `IMPORT_NOW` let the e2e tests point the import at a local
 * server with saved pages, and stay unset everywhere else.
 */
export function importSettings(env: NodeJS.ProcessEnv = process.env): ImportSettings {
  const intervalMs = milliseconds(env.IMPORT_REQUEST_INTERVAL_MS, 'IMPORT_REQUEST_INTERVAL_MS', DEFAULT_INTERVAL_MS);
  const nominatimIntervalMs = milliseconds(
    env.NOMINATIM_REQUEST_INTERVAL_MS,
    'NOMINATIM_REQUEST_INTERVAL_MS',
    DEFAULT_NOMINATIM_INTERVAL_MS,
  );
  const fixedNow = env.IMPORT_NOW ? new Date(env.IMPORT_NOW) : undefined;
  if (fixedNow && Number.isNaN(fixedNow.getTime())) {
    throw new Error('IMPORT_NOW must be a date, e.g. 2026-11-03');
  }
  return {
    userAgent: env.IMPORT_USER_AGENT || DEFAULT_USER_AGENT,
    intervalMs,
    nominatimIntervalMs,
    artWizardApiKey: env.ARTWIZARD_API_KEY ?? '',
    artWizardApiUrl: env.ARTWIZARD_API_URL || ARTWIZARD_API_URL,
    karabasBaseUrl: env.KARABAS_BASE_URL || KARABAS_BASE_URL,
    nominatimBaseUrl: env.NOMINATIM_BASE_URL || NOMINATIM_BASE_URL,
    now: () => fixedNow ?? new Date(),
  };
}

function milliseconds(text: string | undefined, name: string, fallback: number): number {
  const value = text ? Number(text) : fallback;
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a whole number of milliseconds`);
  }
  return value;
}
