// Written with the help of Claude
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { loadMessagingSettings } from '../../dist/infra/messaging/messaging-settings.js';

const turboSms = { TURBOSMS_TOKEN: 'sms-token', TURBOSMS_SENDER: 'Nearby' };

describe('loadMessagingSettings', () => {
  test('logs codes to the console by default outside production', () => {
    assert.deepEqual(loadMessagingSettings({ NODE_ENV: 'development' }), { provider: 'console' });
  });

  test('switches phone codes off by default in production, even with TurboSMS set', () => {
    assert.deepEqual(loadMessagingSettings({ NODE_ENV: 'production', ...turboSms }), { provider: 'disabled' });
  });

  test('sends through TurboSMS when asked to', () => {
    const env = { NODE_ENV: 'production', MESSAGING_PROVIDER: 'turbosms', ...turboSms };

    assert.deepEqual(loadMessagingSettings(env), { provider: 'turbosms', token: 'sms-token', sender: 'Nearby' });
  });

  test('keeps the console in production only when test adapters are allowed', () => {
    const env = { NODE_ENV: 'production', MESSAGING_PROVIDER: 'console', ALLOW_TEST_ADAPTERS: 'true' };

    assert.deepEqual(loadMessagingSettings(env), { provider: 'console' });
  });

  const refused = [
    {
      title: 'refuses TurboSMS without its token',
      env: { MESSAGING_PROVIDER: 'turbosms', TURBOSMS_SENDER: 'Nearby' },
      error: /TURBOSMS_TOKEN/,
    },
    {
      title: 'refuses TurboSMS without a sender',
      env: { MESSAGING_PROVIDER: 'turbosms', TURBOSMS_TOKEN: 'sms-token' },
      error: /TURBOSMS_SENDER/,
    },
    { title: 'refuses an unknown provider', env: { MESSAGING_PROVIDER: 'telegram' }, error: /MESSAGING_PROVIDER/ },
    {
      title: 'refuses the console in production, where it would log the codes',
      env: { NODE_ENV: 'production', MESSAGING_PROVIDER: 'console' },
      error: /MESSAGING_PROVIDER=console/,
    },
  ];

  for (const { title, env, error } of refused) {
    test(title, () => {
      assert.throws(() => loadMessagingSettings(env), error);
    });
  }
});
