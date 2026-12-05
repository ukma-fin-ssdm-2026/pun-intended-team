// Written with the help of Claude
import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';
import type { Transaction } from '../../dist/core/common/transaction.js';
import { PrismaAccountsRepository } from '../../dist/infra/prisma/prisma-accounts.repository.js';
import type { PersonalDataCipher } from '../../dist/infra/prisma/personal-data-cipher.js';
import type { PrismaService } from '../../dist/infra/prisma/prisma.service.js';
import { ACCOUNT_ID, OTHER_ACCOUNT_ID } from './fixtures/accounts.ts';

/** An account row as Prisma returns it, still pending. */
function aPendingRow(id: string) {
  return { id, role: 'user', status: 'pending', contactIdentifier: null, dateOfBirth: null };
}

describe('PrismaAccountsRepository.findDatesOfBirth', () => {
  test('gives the decrypted date of birth of each account that has one', async () => {
    const findMany = mock.fn(() => Promise.resolve([{ id: ACCOUNT_ID, dateOfBirth: Buffer.from('sealed') }]));
    const cipher = { decrypt: mock.fn(() => '2001-05-14') };
    const repository = new PrismaAccountsRepository(
      { account: { findMany } } as unknown as PrismaService,
      cipher as unknown as PersonalDataCipher,
    );

    const dates = await repository.findDatesOfBirth([ACCOUNT_ID, OTHER_ACCOUNT_ID]);

    assert.deepEqual([...dates], [[ACCOUNT_ID, '2001-05-14']]);
    assert.deepEqual(findMany.mock.calls[0]?.arguments, [
      {
        where: { id: { in: [ACCOUNT_ID, OTHER_ACCOUNT_ID] }, dateOfBirth: { not: null } },
        select: { id: true, dateOfBirth: true },
      },
    ]);
  });
});

describe('PrismaAccountsRepository.findIdsWithStatus', () => {
  test('gives the ids of the accounts with the status', async () => {
    const findMany = mock.fn(() => Promise.resolve([{ id: OTHER_ACCOUNT_ID }]));
    const repository = new PrismaAccountsRepository(
      { account: { findMany } } as unknown as PrismaService,
      {} as unknown as PersonalDataCipher,
    );

    const ids = await repository.findIdsWithStatus([ACCOUNT_ID, OTHER_ACCOUNT_ID], 'banned');

    assert.deepEqual(ids, [OTHER_ACCOUNT_ID]);
    assert.deepEqual(findMany.mock.calls[0]?.arguments, [
      { where: { id: { in: [ACCOUNT_ID, OTHER_ACCOUNT_ID] }, status: 'banned' }, select: { id: true } },
    ]);
  });
});

describe('PrismaAccountsRepository.setStatus', () => {
  test('sets the status in the transaction it is given', async () => {
    const outside = mock.fn(() => Promise.resolve({}));
    const update = mock.fn(() => Promise.resolve({}));
    const repository = new PrismaAccountsRepository(
      { account: { update: outside } } as unknown as PrismaService,
      {} as unknown as PersonalDataCipher,
    );

    await repository.setStatus(ACCOUNT_ID, 'banned', { account: { update } } as unknown as Transaction);

    assert.equal(outside.mock.callCount(), 0);
    assert.deepEqual(update.mock.calls[0]?.arguments, [{ where: { id: ACCOUNT_ID }, data: { status: 'banned' } }]);
  });
});

describe('PrismaAccountsRepository.findOverviews', () => {
  const CREATED = new Date('2026-10-12T09:30:00Z');

  function makeOverviewRepository() {
    const findMany = mock.fn<(args: unknown) => Promise<unknown[]>>(() =>
      Promise.resolve([
        {
          ...aPendingRow(ACCOUNT_ID),
          status: 'active',
          dateOfBirth: Buffer.from('sealed'),
          createdAt: CREATED,
          authMethods: [{ type: 'google' }, { type: 'password' }],
        },
        { ...aPendingRow(OTHER_ACCOUNT_ID), createdAt: CREATED, authMethods: [{ type: 'google' }] },
      ]),
    );
    const cipher = { decrypt: mock.fn(() => '2001-05-14') };
    const repository = new PrismaAccountsRepository(
      { account: { findMany } } as unknown as PrismaService,
      cipher as unknown as PersonalDataCipher,
    );
    return { repository, findMany };
  }

  test('gives each account with its sign-in methods and decrypted date of birth, never its phone', async () => {
    const { repository } = makeOverviewRepository();

    const { items, page } = await repository.findOverviews({}, { limit: 20, offset: 0 });

    assert.deepEqual(items, [
      {
        id: ACCOUNT_ID,
        role: 'user',
        status: 'active',
        signInMethods: ['google', 'password'],
        dateOfBirth: '2001-05-14',
        createdAt: CREATED.toISOString(),
      },
      {
        id: OTHER_ACCOUNT_ID,
        role: 'user',
        status: 'pending',
        signInMethods: ['google'],
        dateOfBirth: null,
        createdAt: CREATED.toISOString(),
      },
    ]);
    assert.equal(page.hasMore, false);
  });

  test('filters by role, status and ids, newest first', async () => {
    const { repository, findMany } = makeOverviewRepository();

    await repository.findOverviews({ role: 'admin', status: 'active', ids: [ACCOUNT_ID] }, { limit: 20, offset: 40 });

    const args = findMany.mock.calls[0]?.arguments[0] as Record<string, unknown>;
    assert.deepEqual(args.where, { role: 'admin', status: 'active', id: { in: [ACCOUNT_ID] } });
    assert.deepEqual(args.orderBy, [{ createdAt: 'desc' }, { id: 'asc' }]);
    assert.equal(args.skip, 40);
    assert.equal(args.take, 21);
  });
});
