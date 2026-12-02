// Written with the help of Claude
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, mock, test } from 'node:test';
import { Logger } from '@nestjs/common';
import { codeText, TurboSmsMessagingProvider } from '../../dist/infra/messaging/turbosms-messaging-provider.js';
import { PHONE } from './fixtures/accounts.ts';
import { startFakeProvider } from './fixtures/fake-provider.ts';

const TOKEN = 'turbosms-test-token';
const SENDER = 'Nearby';
const CODE = '123456';

let turboSms: Awaited<ReturnType<typeof startFakeProvider>> | undefined;

afterEach(async () => {
  await turboSms?.close();
});

describe('TurboSmsMessagingProvider', () => {
  test('sends the template text from our sender to the number without + and returns the message id', async () => {
    turboSms = await startFakeProvider(() => ({
      body: {
        response_code: 800,
        response_status: 'SUCCESS_MESSAGE_ACCEPTED',
        response_result: [{ phone: PHONE.slice(1), response_code: 0, message_id: 'message-1', response_status: 'OK' }],
      },
    }));
    const sender = new TurboSmsMessagingProvider(TOKEN, SENDER, turboSms.baseUrl);

    const delivery = await sender.sendCode(PHONE, CODE);

    assert.deepEqual(delivery, { channel: 'sms', providerRequestId: 'message-1' });
    const [request] = turboSms.received;
    assert.equal(request?.path, '/message/send.json');
    assert.equal(request?.authorization, `Bearer ${TOKEN}`);
    const body = request?.body as { recipients: string[]; sms: { sender: string; text: string } };
    assert.deepEqual(body.recipients, [PHONE.slice(1)]);
    assert.equal(body.sms.sender, SENDER);
    assert.equal(body.sms.text, codeText(CODE));
    assert.equal(codeText(CODE), 'Привіт! Твій код для входу в Nearby: 123456');
  });

  test('throws with the recipient status when TurboSMS refuses the number', async () => {
    turboSms = await startFakeProvider(() => ({
      body: {
        response_code: 802,
        response_status: 'SUCCESS_MESSAGE_PARTIAL_ACCEPTED',
        response_result: [{ response_code: 404, message_id: null, response_status: 'NOT_ALLOWED_NUMBER_STOPLIST' }],
      },
    }));
    const sender = new TurboSmsMessagingProvider(TOKEN, SENDER, turboSms.baseUrl);

    await assert.rejects(sender.sendCode(PHONE, CODE), /NOT_ALLOWED_NUMBER_STOPLIST/);
  });

  test('throws with the request status when TurboSMS refuses the whole request', async () => {
    turboSms = await startFakeProvider(() => ({
      body: { response_code: 203, response_status: 'REQUIRED_BALANCE', response_result: null },
    }));
    const sender = new TurboSmsMessagingProvider(TOKEN, SENDER, turboSms.baseUrl);

    await assert.rejects(sender.sendCode(PHONE, CODE), /REQUIRED_BALANCE/);
  });

  // TurboSMS finishes a send even after the client gives up, so the SMS may still arrive with this code.
  test('counts a send that runs out of time as sent, without a message id', async () => {
    const silent = createServer(() => {});
    await new Promise<void>((resolve) => silent.listen(0, resolve));
    const { port } = silent.address() as AddressInfo;
    const warn = mock.method(Logger.prototype, 'warn', () => {});
    const sender = new TurboSmsMessagingProvider(TOKEN, SENDER, `http://localhost:${port}`, 50);

    const delivery = await sender.sendCode(PHONE, CODE);

    assert.deepEqual(delivery, { channel: 'sms', providerRequestId: null });
    assert.equal(warn.mock.callCount(), 1);
    warn.mock.restore();
    silent.closeAllConnections();
    await new Promise((resolve) => silent.close(resolve));
  });
});
