// Written with the help of Claude
import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';
import { DomainError } from '../../dist/core/common/domain-error.js';
import type { PlaceLookup } from '../../dist/core/listings/adapters/place-lookup.js';
import { MAX_WAITING_LOOKUPS, PlacesService } from '../../dist/core/listings/services/places.service.js';
import type { PlaceDescription, Point } from '../../dist/core/listings/types/place.js';

const ARSENAL: PlaceDescription = { name: 'Мистецький Арсенал', address: 'вулиця Лаврська, 10-12, Печерський район' };
const POINT: Point = { lat: 50.4357123, lng: 30.5555456 };
const DAY_MS = 24 * 60 * 60 * 1000;

function makeService(
  describe: (point: Point) => Promise<PlaceDescription | undefined> = () => Promise.resolve(ARSENAL),
) {
  const placeLookup = { describe: mock.fn(describe) };
  return { service: new PlacesService(placeLookup as unknown as PlaceLookup), placeLookup };
}

function isDomainError(code: string) {
  return (error: unknown) => error instanceof DomainError && error.code === code;
}

describe('PlacesService.describe', () => {
  test('asks the lookup for the point rounded to 5 decimals', async () => {
    const { service, placeLookup } = makeService();

    assert.deepEqual(await service.describe(POINT), ARSENAL);
    assert.deepEqual(placeLookup.describe.mock.calls[0]?.arguments, [{ lat: 50.43571, lng: 30.55555 }]);
  });

  test('answers a point it was asked about lately from memory, the same rounded point too', async () => {
    const { service, placeLookup } = makeService();

    await service.describe(POINT, 0);
    await service.describe({ lat: 50.435714, lng: 30.555549 }, 1000);

    assert.equal(placeLookup.describe.mock.callCount(), 1);
  });

  test('asks again after a day', async () => {
    const { service, placeLookup } = makeService();

    await service.describe(POINT, 0);
    await service.describe(POINT, DAY_MS + 1);

    assert.equal(placeLookup.describe.mock.callCount(), 2);
  });

  test('answers NOT_FOUND when nothing is there, and remembers that too', async () => {
    const { service, placeLookup } = makeService(() => Promise.resolve(undefined));

    await assert.rejects(service.describe(POINT, 0), isDomainError('NOT_FOUND'));
    await assert.rejects(service.describe(POINT, 1), isDomainError('NOT_FOUND'));
    assert.equal(placeLookup.describe.mock.callCount(), 1);
  });

  test('answers PLACE_LOOKUP_UNAVAILABLE when the lookup cannot be reached, and asks again next time', async () => {
    const { service, placeLookup } = makeService(() => Promise.reject(new Error('timeout')));

    await assert.rejects(service.describe(POINT, 0), isDomainError('PLACE_LOOKUP_UNAVAILABLE'));
    await assert.rejects(service.describe(POINT, 1), isDomainError('PLACE_LOOKUP_UNAVAILABLE'));
    assert.equal(placeLookup.describe.mock.callCount(), 2);
  });

  test('refuses a point outside Kyiv without asking the lookup', async () => {
    const { service, placeLookup } = makeService();

    await assert.rejects(service.describe({ lat: 49.8441, lng: 24.0262 }), isDomainError('PLACE_OUTSIDE_CITY'));
    assert.equal(placeLookup.describe.mock.callCount(), 0);
  });

  test('names the coordinate that is outside the city', async () => {
    const { service } = makeService();
    const fieldOf = async (point: Point) => {
      const error = await service.describe(point).catch((caught: unknown) => caught);
      assert.ok(error instanceof DomainError && error.code === 'PLACE_OUTSIDE_CITY');
      return error.field;
    };

    assert.deepEqual(await fieldOf({ lat: 49.8441, lng: 30.5555 }), ['lat']);
    assert.deepEqual(await fieldOf({ lat: 50.4357, lng: 24.0262 }), ['lng']);
    assert.deepEqual(await fieldOf({ lat: 49.8441, lng: 24.0262 }), ['lat', 'lng']);
  });

  test('asks the lookup once for callers who want the same point at once, and gives each the answer', async () => {
    const answer = deferred<PlaceDescription | undefined>();
    const { service, placeLookup } = makeService(() => answer.promise);

    const first = service.describe(POINT, 0);
    const second = service.describe({ lat: 50.435714, lng: 30.555549 }, 0);
    answer.resolve(ARSENAL);

    assert.deepEqual(await Promise.all([first, second]), [ARSENAL, ARSENAL]);
    assert.equal(placeLookup.describe.mock.callCount(), 1);
  });

  test('tells every caller of a shared lookup that failed that the lookup is unavailable', async () => {
    const answer = deferred<PlaceDescription | undefined>();
    const { service, placeLookup } = makeService(() => answer.promise);

    const first = service.describe(POINT, 0);
    const second = service.describe(POINT, 0);
    answer.reject(new Error('timeout'));

    await assert.rejects(first, isDomainError('PLACE_LOOKUP_UNAVAILABLE'));
    await assert.rejects(second, isDomainError('PLACE_LOOKUP_UNAVAILABLE'));
    assert.equal(placeLookup.describe.mock.callCount(), 1);
  });

  test(`refuses another point at once while ${MAX_WAITING_LOOKUPS} are waiting, and takes it once one is answered`, async () => {
    const answers: ReturnType<typeof deferred<PlaceDescription | undefined>>[] = [];
    const { service, placeLookup } = makeService(() => {
      const answer = deferred<PlaceDescription | undefined>();
      answers.push(answer);
      return answer.promise;
    });
    const pointAt = (i: number): Point => ({ lat: 50.4 + i / 1000, lng: 30.5 });

    const waiting = Array.from({ length: MAX_WAITING_LOOKUPS }, (_, i) => service.describe(pointAt(i), 0));
    await assert.rejects(service.describe(pointAt(MAX_WAITING_LOOKUPS), 0), isDomainError('PLACE_LOOKUP_UNAVAILABLE'));
    assert.equal(placeLookup.describe.mock.callCount(), MAX_WAITING_LOOKUPS);
    // The same point as one already waiting joins it, so it is not refused.
    const joined = service.describe(pointAt(0), 0);

    answers[0]?.resolve(ARSENAL);
    assert.deepEqual(await waiting[0], ARSENAL);
    assert.deepEqual(await joined, ARSENAL);
    const next = service.describe(pointAt(MAX_WAITING_LOOKUPS), 0);
    answers.at(-1)?.resolve(ARSENAL);
    assert.deepEqual(await next, ARSENAL);
    assert.equal(placeLookup.describe.mock.callCount(), MAX_WAITING_LOOKUPS + 1);
    for (const answer of answers) answer.resolve(undefined);
    await Promise.allSettled(waiting);
  });
});

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (error: Error) => void = () => {};
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}
