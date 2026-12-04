// Written with the help of Claude
/**
 * Kyiv's bounding box: the geocoder searches only inside it, the import trusts no provider point outside it, and venues
 * and listing places must be inside it.
 */
export const KYIV_AREA = { west: 30.2394, south: 50.2133, east: 30.8259, north: 50.5909 };

export function inKyiv(point: { lat: number; lng: number }): boolean {
  return outsideKyiv(point).length === 0;
}

/** Which coordinates of a point fall outside the box: none, `lat`, `lng` or both. */
export function outsideKyiv({ lat, lng }: { lat: number; lng: number }): ('lat' | 'lng')[] {
  return [
    ...(lat >= KYIV_AREA.south && lat <= KYIV_AREA.north ? [] : ['lat' as const]),
    ...(lng >= KYIV_AREA.west && lng <= KYIV_AREA.east ? [] : ['lng' as const]),
  ];
}
