// Written with the help of Claude
import { beforeEach, describe, expect, jest, test } from '@jest/globals';

import type { Application } from '@/state/applications';

type Call = jest.Mock<(path: string, init?: unknown) => Promise<unknown>>;

// The real client signs requests through the session, which needs the device's secure storage.
jest.mock('@/api/client', () => ({ apiClient: { GET: jest.fn(), POST: jest.fn() } }));

// Each test loads the modules afresh, since the store keeps the applications in module state.
function load() {
  const api = require('@/api/applications') as typeof import('@/api/applications');
  const state = require('@/state/applications') as typeof import('@/state/applications');
  const { apiClient } = require('@/api/client') as { apiClient: { GET: Call; POST: Call } };
  return { ...api, ...state, get: apiClient.GET, post: apiClient.POST };
}

function anApplication(overrides: Partial<Application> = {}): Application {
  return {
    id: 'a1',
    eventId: 'e1',
    sessions: [{ startsAt: '2026-10-25T17:00:00.000Z', cutoffAt: '2026-10-25T16:00:00.000Z' }],
    cutoffAt: '2026-10-25T16:00:00.000Z',
    desiredCompany: 'company',
    afterEventPlans: ['walk'],
    preferredGender: 'female',
    ageMin: 20,
    ageMax: 30,
    status: 'in_pool',
    nextRoundAt: '2026-10-18T17:00:00.000Z',
    createdAt: '2026-10-15T09:00:00.000Z',
    ...overrides,
  };
}

const ok = (data: unknown) => ({ data, response: { ok: true, status: 200 } });
const refused = (status: number, code: string) => ({ error: { error: { code } }, response: { ok: false, status } });

beforeEach(() => {
  jest.resetModules();
});

describe('putApplication', () => {
  test('adds an active application, soonest session first, and drops a withdrawn one', () => {
    const { putApplication, setApplicationsState, applicationsState } = load();
    const later = anApplication({
      id: 'later',
      sessions: [{ startsAt: '2026-10-28T17:00:00.000Z', cutoffAt: '2026-10-28T16:00:00.000Z' }],
    });
    setApplicationsState({ status: 'loaded', applications: [later] });

    putApplication(anApplication({ id: 'sooner' }));
    expect(applicationsState().applications?.map(({ id }) => id)).toEqual(['sooner', 'later']);

    putApplication(anApplication({ id: 'later', status: 'withdrawn' }));
    expect(applicationsState().applications?.map(({ id }) => id)).toEqual(['sooner']);
  });

  test('drops what a save of an earlier session returns', () => {
    const { putApplication, setApplicationsState, applicationsState, applicationsSession, clearApplications } = load();
    const from = applicationsSession();
    clearApplications();
    setApplicationsState({ status: 'loaded', applications: [] });

    putApplication(anApplication(), from);

    expect(applicationsState().applications).toEqual([]);
  });
});

describe('changeAnswers', () => {
  const BEFORE_CUTOFF = new Date('2026-10-20T09:00:00.000Z');
  const answers = {
    desiredCompany: 'dating' as const,
    afterEventPlans: [],
    preferredGender: 'any' as const,
    ageMin: 18,
    ageMax: null,
  };

  test('leaves an application with no day still open as it is', async () => {
    const { changeAnswers, post } = load();

    const result = await changeAnswers(anApplication(), answers, { now: new Date('2026-10-25T16:30:00.000Z') });

    expect(result).toMatchObject({ ok: false, code: 'APPLICATIONS_CLOSED' });
    expect(post).not.toHaveBeenCalled();
  });

  test('withdraws the application and applies again for its open days with the new answers', async () => {
    const { changeAnswers, post } = load();
    post
      .mockResolvedValueOnce(ok(anApplication({ status: 'withdrawn' })))
      .mockResolvedValueOnce(ok(anApplication({ id: 'a2', desiredCompany: 'dating', afterEventPlans: [] })));

    const result = await changeAnswers(anApplication(), answers, { now: BEFORE_CUTOFF });

    expect(result.ok).toBe(true);
    expect(post.mock.calls.map(([path]) => path)).toEqual([
      '/api/v1/applications/{id}/withdraw',
      '/api/v1/events/{id}/applications',
    ]);
    expect(post.mock.calls[1]?.[1]).toEqual({
      params: { path: { id: 'e1' } },
      body: { ...answers, dates: ['2026-10-25'] },
    });
  });

  test('applies again for newly picked days, and restores the old days when they are refused', async () => {
    const { changeAnswers, post } = load();
    post
      .mockResolvedValueOnce(ok(anApplication({ status: 'withdrawn' })))
      .mockResolvedValueOnce(refused(422, 'INVALID_SESSION_DAY'))
      .mockResolvedValueOnce(ok(anApplication({ id: 'a3' })));

    const result = await changeAnswers(anApplication(), answers, { dates: ['2026-10-26'], now: BEFORE_CUTOFF });

    expect(result).toMatchObject({ ok: false, code: 'INVALID_SESSION_DAY' });
    expect(post.mock.calls[1]?.[1]).toMatchObject({ body: { ...answers, dates: ['2026-10-26'] } });
    expect(post.mock.calls[2]?.[1]).toMatchObject({
      body: { desiredCompany: 'company', afterEventPlans: ['walk'], dates: ['2026-10-25'] },
    });
  });

  test('applies again with the old answers and preferences when the new application is refused', async () => {
    const { changeAnswers, post } = load();
    post
      .mockResolvedValueOnce(ok(anApplication({ status: 'withdrawn' })))
      .mockResolvedValueOnce(refused(422, 'APPLICATIONS_CLOSED'))
      .mockResolvedValueOnce(ok(anApplication({ id: 'a3' })));

    const result = await changeAnswers(anApplication(), answers, { now: BEFORE_CUTOFF });

    expect(result).toMatchObject({ ok: false, code: 'APPLICATIONS_CLOSED' });
    expect(post.mock.calls[2]?.[1]).toMatchObject({
      body: { desiredCompany: 'company', afterEventPlans: ['walk'], preferredGender: 'female', ageMin: 20, ageMax: 30 },
    });
  });

  test('stops when the withdrawal is refused', async () => {
    const { changeAnswers, post } = load();
    post.mockResolvedValueOnce(refused(409, 'CONFLICT'));

    const result = await changeAnswers(anApplication(), answers, { now: BEFORE_CUTOFF });

    expect(result).toMatchObject({ ok: false, code: 'CONFLICT' });
    expect(post).toHaveBeenCalledTimes(1);
  });
});

describe('matchingPhase', () => {
  const now = new Date('2026-10-25T12:00:00.000Z');

  test('waits for a round while one is coming', () => {
    const { matchingPhase } = load();
    expect(matchingPhase(anApplication(), now)).toBe('rounds');
  });

  test('is in open mode with no round left before the cutoff', () => {
    const { matchingPhase } = load();
    expect(matchingPhase(anApplication({ nextRoundAt: null }), now)).toBe('open');
  });

  test('is over once the cutoff has passed', () => {
    const { matchingPhase } = load();
    expect(matchingPhase(anApplication({ nextRoundAt: null, cutoffAt: '2026-10-25T11:00:00.000Z' }), now)).toBe('over');
  });

  // FR-018
  test('is over for an application that found no match', () => {
    const { matchingPhase } = load();
    expect(matchingPhase(anApplication({ status: 'no_match', nextRoundAt: null }), now)).toBe('over');
  });
});

// FR-018
describe('dismissApplication', () => {
  test('takes the application off the list once the API dismisses it', async () => {
    const { dismissApplication, setApplicationsState, applicationsState, post } = load();
    const noMatch = anApplication({ status: 'no_match', nextRoundAt: null });
    setApplicationsState({ status: 'loaded', applications: [noMatch, anApplication({ id: 'a2' })] });
    post.mockResolvedValue(ok(noMatch));

    const result = await dismissApplication('a1');

    expect(result.ok).toBe(true);
    expect(post).toHaveBeenCalledWith('/api/v1/applications/{id}/dismiss', { params: { path: { id: 'a1' } } });
    expect(applicationsState().applications?.map(({ id }) => id)).toEqual(['a2']);
  });

  test('keeps the application when the API refuses', async () => {
    const { dismissApplication, setApplicationsState, applicationsState, post } = load();
    setApplicationsState({ status: 'loaded', applications: [anApplication()] });
    post.mockResolvedValue(refused(409, 'CONFLICT'));

    const result = await dismissApplication('a1');

    expect(result.ok).toBe(false);
    expect(applicationsState().applications?.map(({ id }) => id)).toEqual(['a1']);
  });
});

describe('resumeApplication', () => {
  test('puts in the application as the API returns it, also once it ends with no match', async () => {
    const { resumeApplication, setApplicationsState, applicationsState, post } = load();
    setApplicationsState({ status: 'loaded', applications: [anApplication({ status: 'paused', nextRoundAt: null })] });
    post.mockResolvedValue(ok(anApplication({ status: 'no_match', nextRoundAt: null })));

    const result = await resumeApplication('a1');

    expect(result.ok).toBe(true);
    expect(post).toHaveBeenCalledWith('/api/v1/applications/{id}/resume', { params: { path: { id: 'a1' } } });
    expect(applicationsState().applications?.map(({ status }) => status)).toEqual(['no_match']);
  });

  test('keeps the application paused when the API refuses', async () => {
    const { resumeApplication, setApplicationsState, applicationsState, post } = load();
    setApplicationsState({ status: 'loaded', applications: [anApplication({ status: 'paused' })] });
    post.mockResolvedValue(refused(409, 'CONFLICT'));

    const result = await resumeApplication('a1');

    expect(result.ok).toBe(false);
    expect(applicationsState().applications?.map(({ status }) => status)).toEqual(['paused']);
  });
});

describe('openSessions', () => {
  const two = anApplication({
    sessions: [
      { startsAt: '2026-10-25T17:00:00.000Z', cutoffAt: '2026-10-25T16:00:00.000Z' },
      { startsAt: '2026-10-26T17:00:00.000Z', cutoffAt: '2026-10-26T16:00:00.000Z' },
    ],
  });

  test('leaves out the days whose cutoff has passed', () => {
    const { openSessions } = load();
    expect(openSessions(two, new Date('2026-10-25T18:00:00.000Z')).map(({ startsAt }) => startsAt)).toEqual([
      '2026-10-26T17:00:00.000Z',
    ]);
  });

  test('keeps every day once none is open', () => {
    const { openSessions } = load();
    expect(openSessions(two, new Date('2026-10-27T00:00:00.000Z'))).toHaveLength(2);
  });
});
