// Written with the help of Claude
import { kyivDay } from '@/dates';
import {
  applicationsSession,
  applicationsState,
  dropApplication,
  putApplication,
  setApplicationsState,
  type Application,
} from '@/state/applications';
import { invalidateMatches } from '@/state/matches';

import { apiClient } from './client';
import { call, type ApiResult } from './public-client';
import type { components } from './schema';

export type ApplicationAnswers = Omit<components['schemas']['CreateApplicationBody'], 'date'>;

let request: { session: number; done: Promise<void> } | undefined;

// One request at a time per session, however many screens ask. A loaded list stays while it is read again.
export function loadMyApplications() {
  const from = applicationsSession();
  if (request?.session === from) return request.done;
  const done = (async () => {
    if (applicationsState().status !== 'loaded') setApplicationsState({ status: 'loading' }, from);
    const result = await call(() => apiClient.GET('/api/v1/me/applications'));
    setApplicationsState(result.ok ? { status: 'loaded', applications: result.data } : { status: 'error' }, from);
  })().finally(() => {
    if (request?.done === done) request = undefined;
  });
  request = { session: from, done };
  return done;
}

async function saved(result: Promise<ApiResult<Application>>) {
  const from = applicationsSession();
  const outcome = await result;
  if (outcome.ok) {
    if (applicationsState().status === 'loaded') putApplication(outcome.data, from);
    else void loadMyApplications();
  }
  return outcome;
}

// `dates` are the Kyiv days of a multi-day event the user can go on; a single-day event needs none.
export function applyToEvent(eventId: string, answers: ApplicationAnswers, dates?: string[]) {
  return saved(
    call(() =>
      apiClient.POST('/api/v1/events/{id}/applications', {
        params: { path: { id: eventId } },
        body: { ...answers, ...(dates?.length && { dates }) },
      }),
    ),
  );
}

// Withdrawing a paired application also cancels its proposal.
export async function withdrawApplication(id: string) {
  const result = await saved(
    call(() => apiClient.POST('/api/v1/applications/{id}/withdraw', { params: { path: { id } } })),
  );
  if (result.ok) invalidateMatches();
  return result;
}

// The "yes" to continuing after an unanswered proposal: it may come back paired, or with no match once no day is open.
export async function resumeApplication(id: string) {
  const result = await saved(
    call(() => apiClient.POST('/api/v1/applications/{id}/resume', { params: { path: { id } } })),
  );
  if (result.ok) invalidateMatches();
  return result;
}

// Takes an application that found no match off the Метчі tab (FR-018).
export async function dismissApplication(id: string) {
  const from = applicationsSession();
  const result = await call(() => apiClient.POST('/api/v1/applications/{id}/dismiss', { params: { path: { id } } }));
  if (result.ok) dropApplication(id, from);
  return result;
}

// The API cannot edit an application, so new answers withdraw it and apply again, for the newly picked `dates` or for
// its days that are still open. When the new application is refused, the old answers are sent again for those open
// days, so the user stays in the pool if the API allows it. With no day open, the application is left as it is.
export async function changeAnswers(
  application: Application,
  answers: ApplicationAnswers,
  { dates: picked, now = new Date() }: { dates?: string[]; now?: Date } = {},
) {
  const openDays = application.sessions
    .filter(({ cutoffAt }) => Date.parse(cutoffAt) > now.getTime())
    .map(({ startsAt }) => kyivDay(new Date(startsAt)));
  const dates = picked ?? openDays;
  if (dates.length === 0) return { ok: false, status: 422, code: 'APPLICATIONS_CLOSED' } as const;
  const withdrawn = await withdrawApplication(application.id);
  if (!withdrawn.ok) return withdrawn;
  const applied = await applyToEvent(application.eventId, answers, dates);
  if (!applied.ok && openDays.length > 0) {
    const { desiredCompany, afterEventPlans, preferredGender, ageMin, ageMax } = application;
    await applyToEvent(
      application.eventId,
      { desiredCompany, afterEventPlans, preferredGender, ageMin, ageMax },
      openDays,
    );
  }
  return applied;
}
