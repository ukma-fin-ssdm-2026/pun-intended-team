// Written with the help of Claude
// TC-10 / PERF-001: GET /api/v1/events and GET /api/v1/listings at 500 concurrent sessions for 10 minutes
// (npm run test:perf).
/* global __ENV */
import http from 'k6/http';
import { check, fail, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:4100';
// The access token of a signed-in account; it is valid for 60 minutes, longer than the run.
const TOKEN = __ENV.PERF_TOKEN;
// Lowered for a smoke run; PERF-001 is checked only at the defaults.
const VUS = Number(__ENV.PERF_VUS || 500);
const DURATION = __ENV.PERF_DURATION || '10m';

export const options = {
  discardResponseBodies: true,
  scenarios: {
    catalog: { executor: 'constant-vus', vus: VUS, duration: DURATION },
  },
  // PERF-001 fit criterion, for each endpoint. k6 exits with a non-zero code when one fails.
  thresholds: {
    'http_req_duration{scenario:catalog,endpoint:events}': ['p(95)<=1000', 'p(99)<=2000', 'max<=5000'],
    'http_req_duration{scenario:catalog,endpoint:listings}': ['p(95)<=1000', 'p(99)<=2000', 'max<=5000'],
    'http_req_failed{scenario:catalog,endpoint:events}': ['rate==0'],
    'http_req_failed{scenario:catalog,endpoint:listings}': ['rate==0'],
  },
};

// One token for all VUs, so the run does not sign in.
export function setup() {
  if (!TOKEN) {
    fail('PERF_TOKEN is not set: sign in and pass the access token');
  }
  for (const path of ['/api/v1/events', '/api/v1/listings']) {
    const res = http.get(`${BASE_URL}${path}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (res.status !== 200) {
      fail(`GET ${path} at ${BASE_URL} answered ${res.status}; is the API running and the token valid?`);
    }
  }
  return { token: TOKEN };
}

export default function (data) {
  // k6 asks for an uncompressed body unless told otherwise; the app and browsers accept gzip.
  const headers = { Authorization: `Bearer ${data.token}`, 'Accept-Encoding': 'gzip, br' };
  const events = http.get(`${BASE_URL}/api/v1/events`, { headers, tags: { endpoint: 'events' } });
  check(events, { 'events status is 200': (r) => r.status === 200 });
  sleep(1);
  const listings = http.get(`${BASE_URL}/api/v1/listings`, { headers, tags: { endpoint: 'listings' } });
  check(listings, { 'listings status is 200': (r) => r.status === 200 });
  sleep(1);
}
