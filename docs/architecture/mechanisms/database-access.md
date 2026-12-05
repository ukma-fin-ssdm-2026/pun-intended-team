# Database Access

## Decision

Each process connects with its **own database role**, so a compromised import service cannot read personal data (ADR-001). Schema changes use a separate role that no running process holds.

## Roles

| Role | Used by | Can do |
|---|---|---|
| `nearby`, the owner (`POSTGRES_USER`) | Prisma migrations (CI / deploy); a restore by hand | Change the schema. No running process holds it: not the API, the import or the backup. |
| `nearby_main` | Main server (CMP-02) | Read and write all application tables and the job queue's tables in the schema `pgboss` ([job queue](job-queue.md)); no schema changes |
| `nearby_import` | Import service (CMP-03) | Write imported `events` and `venues`, `import_runs`, skipped records; read `categories`; read and write the job queue's tables in the schema `pgboss`, as `nearby_main` does (the `import_job_queue` migration), to run `import.run` and to enqueue `event.changed`. |
| `nearby_backup` | Backup service (`deploy/backup-db.sh`) | Read every table in every schema (`pg_read_all_data`, also schemas and tables created later, such as `pgboss`) for `pg_dump`; insert into `backup_runs`. No other write, no schema changes. A restore is not its job: the owner does it by hand ([Backups and restore](../../operations/staging.md#backups-and-restore)). Row-level security is not used; `pg_read_all_data` would not bypass it. |

Roles and grants are created in a migration; each process gets its own connection string from the env file on its host.

## Time Limits

Every database call of the main server has a time limit, so a locked table or a database that stops answering ends a request with `503 SERVICE_UNAVAILABLE` instead of holding it open (REL-01). [`database-timeouts.ts`](../../../src/infra/prisma/database-timeouts.ts) reads them from the `DATABASE_*_TIMEOUT_MS` variables ([README](../../../README.md)) and hands them to the pg pool of `PrismaPg`: the wait for a connection, `statement_timeout`, `lock_timeout`, `idle_in_transaction_session_timeout`, and a client `query_timeout` 1 second after the statement timeout. The import service and migrations do not use them yet.

## Transactions

`core` starts a transaction through the abstract class `TransactionRunner` ([`transaction-runner.ts`](../../../src/core/common/transaction-runner.ts)), which `InfraModule` binds to a Prisma interactive transaction on the API's connection, and `ImportInfraModule` on the import's, as `nearby_import`. `run` commits when `work` returns and rolls back when it throws. The `tx` it hands over is an opaque `Transaction`; only `infra` knows it is a Prisma transaction client.

```ts
await this.transactions.run(async (tx) => {
  const match = await this.matchesRepository.propose(proposal, tx);
  await this.jobs.enqueue('matching.expire', { matchId: match.id }, { runAt: proposal.validUntil }, tx);
});
```

Repositories join a transaction only where a method takes `tx`, as applying for a match does: the sessions, the application and the round jobs commit together. Add the parameter when a use case needs it, in the abstract class and in the Prisma repository, which runs on [`clientOf`](../../../src/infra/prisma/transaction-client.ts):

```ts
// core/matching/repositories/matches.repository.ts
abstract findById(id: string, tx?: Transaction): Promise<MatchRecord | undefined>;

// infra/prisma/prisma-matches.repository.ts
async findById(id: string, tx?: Transaction): Promise<MatchRecord | undefined> {
  const row = await clientOf(this.prisma, tx).match.findUnique({ where: { id }, include: withApplications });
  return row ? toMatchRecord(row) : undefined;
}
```

A transaction that takes longer than Prisma's interactive-transaction timeout is rolled back: by default 5 seconds to run and 2 seconds to wait for a connection. Keep `work` short, and do no calls to other services in it. A use case that changes many rows at once passes a longer limit, `run(work, { timeoutMs })`, and does its reads and writes in batches rather than one row at a time: `event.changed` changes every applicant of an event in one transaction and allows it a minute. Without `tx` a repository method runs on its own.

A repository that opens its own transaction for one method (`updateLockout`, `createWithinLimit`) is fine while the method is self-contained; a use case that spans several repositories or enqueues a job uses `TransactionRunner`.

## Not Done

**No row-level security** on `events.source` and `venues.source`. It would stop the import role from modifying organization-created events and venues, but it fails silently (0 rows affected instead of an error) and the risk is small — a compromised import service can already put bad content into the catalog through imported events. Accepted risk, recorded in the threat model.

## AI Usage Note

Drafted with Claude from an architecture discussion led by Viktoriia Baran.
