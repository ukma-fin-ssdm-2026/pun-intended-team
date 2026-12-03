// Written with the help of Claude
import { DomainError } from '../../common/domain-error.ts';
import { inKyiv, outsideKyiv } from '../../common/kyiv-area.ts';
import type { Point } from '../types/place.ts';

/** A listing's place is in Kyiv, as the catalog's venues are. */
export function requirePlaceInKyiv(point: Point, field: string): void {
  if (!inKyiv(point)) {
    throw new DomainError('PLACE_OUTSIDE_CITY', 'The place must be in Kyiv', field);
  }
}

/** A point given as `lat` and `lng` is in Kyiv; the error names the coordinates outside the city's box. */
export function requireCoordinatesInKyiv(point: Point): void {
  const outside = outsideKyiv(point);
  if (outside.length > 0) {
    throw new DomainError('PLACE_OUTSIDE_CITY', 'The place must be in Kyiv', outside);
  }
}
