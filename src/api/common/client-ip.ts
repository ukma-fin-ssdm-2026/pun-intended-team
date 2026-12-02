// Written with the help of Claude
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/** The caller's IP address; behind a proxy, the one TRUST_PROXY lets Express read from X-Forwarded-For. */
export const ClientIp = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string | undefined =>
    context.switchToHttp().getRequest<{ ip?: string }>().ip,
);
