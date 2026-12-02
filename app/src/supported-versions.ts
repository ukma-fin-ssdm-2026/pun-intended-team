// Written with the help of Claude

/** Whether `version` (e.g. 1.2.0) comes before `minimum`; a version that cannot be read is not older. */
export function isOlderVersion(version: string | undefined, minimum: string): boolean {
  if (!version || !/^\d+(\.\d+)*$/.test(version)) return false;
  const [a, b] = [version, minimum].map((value) => value.split('.').map(Number));
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference < 0;
  }
  return false;
}

// Array.prototype.at is the newest built-in the app uses without a polyfill: Chrome and Edge 92, Firefox 90, Safari 15.4.
export function isUnsupportedBrowser(): boolean {
  return typeof Array.prototype.at !== 'function';
}
