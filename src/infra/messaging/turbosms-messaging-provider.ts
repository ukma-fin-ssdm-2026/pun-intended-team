// Written with the help of Claude
import { Logger } from '@nestjs/common';
import { z } from 'zod';
import { MessagingProvider } from '../../core/notifications/adapters/messaging-provider.ts';
import type { CodeDelivery } from '../../core/notifications/types/code-delivery.ts';
import { maskPhone } from './mask-phone.ts';

const BASE_URL = 'https://api.turbosms.ua';
const TIMEOUT_MS = 10_000;

const SendResponse = z.object({
  response_status: z.string(),
  response_result: z.array(z.object({ response_status: z.string(), message_id: z.string().nullable() })).nullable(),
});

/** TurboSMS refuses a code SMS to a Ukrainian number unless it matches a template approved in the account. */
export function codeText(code: string): string {
  return `Привіт! Твій код для входу в Nearby: ${code}`;
}

/** Codes by SMS through TurboSMS. */
export class TurboSmsMessagingProvider implements MessagingProvider {
  readonly sendsCodes = true;
  private readonly logger = new Logger('Messaging');

  constructor(
    private readonly token: string,
    private readonly sender: string,
    private readonly baseUrl = BASE_URL,
    private readonly timeoutMs = TIMEOUT_MS,
  ) {}

  /**
   * Throws when TurboSMS refuses the SMS. TurboSMS finishes a send even after the client gives up, so a request that
   * runs out of time counts as sent, without a message id: the code is kept, and the SMS may still arrive.
   */
  async sendCode(phone: string, code: string): Promise<CodeDelivery> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/message/send.json`, {
        method: 'POST',
        headers: { authorization: `Bearer ${this.token}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          // TurboSMS takes numbers without the leading +.
          recipients: [phone.replace(/^\+/, '')],
          sms: { sender: this.sender, text: codeText(code) },
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'TimeoutError') {
        this.logger.warn(`TurboSMS did not answer within ${this.timeoutMs / 1000} s for ${maskPhone(phone)}`);
        return { channel: 'sms', providerRequestId: null };
      }
      throw error;
    }
    const body = SendResponse.parse(await response.json());
    const [recipient] = body.response_result ?? [];
    if (!recipient?.message_id) {
      throw new Error(`TurboSMS: ${recipient?.response_status ?? body.response_status}`);
    }
    return { channel: 'sms', providerRequestId: recipient.message_id };
  }
}
