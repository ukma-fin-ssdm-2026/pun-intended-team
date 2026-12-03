// Written with the help of Claude
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { importSettings } from '../../dist/infra/providers/import-settings.js';

describe('importSettings', () => {
  test('waits 2 s between Nominatim requests by default, so the API and the import together send 1 a second', () => {
    assert.equal(importSettings({}).nominatimIntervalMs, 2000);
  });

  test('keeps 1 s between requests to a ticket site', () => {
    assert.equal(importSettings({}).intervalMs, 1000);
  });

  test('reads both intervals from the environment, each on its own', () => {
    const settings = importSettings({ IMPORT_REQUEST_INTERVAL_MS: '0', NOMINATIM_REQUEST_INTERVAL_MS: '1000' });

    assert.equal(settings.intervalMs, 0);
    assert.equal(settings.nominatimIntervalMs, 1000);
  });

  test('rejects an interval that is not a whole number of milliseconds', () => {
    assert.throws(() => importSettings({ NOMINATIM_REQUEST_INTERVAL_MS: '1.5' }), /NOMINATIM_REQUEST_INTERVAL_MS/);
    assert.throws(() => importSettings({ NOMINATIM_REQUEST_INTERVAL_MS: '-1' }), /NOMINATIM_REQUEST_INTERVAL_MS/);
  });
});
