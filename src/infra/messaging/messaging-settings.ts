// Written with the help of Claude
export type MessagingSettings =
  { provider: 'disabled' } | { provider: 'console' } | { provider: 'turbosms'; token: string; sender: string };

/**
 * Read at startup. Outside production codes go to the console by default; in production phone codes are off
 * (`disabled`) unless `turbosms` is set, which needs the TurboSMS token and sender.
 * Production refuses the console unless ALLOW_TEST_ADAPTERS is `true`, which only the e2e tests set.
 */
export function loadMessagingSettings(env: NodeJS.ProcessEnv = process.env): MessagingSettings {
  const isProduction = env.NODE_ENV === 'production';
  const provider = env.MESSAGING_PROVIDER || (isProduction ? 'disabled' : 'console');
  if (provider === 'disabled') {
    return { provider };
  }
  if (provider === 'console') {
    if (isProduction && env.ALLOW_TEST_ADAPTERS !== 'true') {
      throw new Error('MESSAGING_PROVIDER=console would log the codes instead of sending them: not in production');
    }
    return { provider };
  }
  if (provider !== 'turbosms') {
    throw new Error('MESSAGING_PROVIDER must be disabled, console or turbosms');
  }
  if (!env.TURBOSMS_TOKEN) {
    throw new Error('TURBOSMS_TOKEN is not set: see .env.example');
  }
  if (!env.TURBOSMS_SENDER) {
    throw new Error('TURBOSMS_SENDER is not set: the sender name activated in TurboSMS');
  }
  return { provider, token: env.TURBOSMS_TOKEN, sender: env.TURBOSMS_SENDER };
}
