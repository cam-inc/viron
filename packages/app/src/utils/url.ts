/**
 * Returns true only when the given value is an absolute URL whose scheme is in `protocols`.
 * Use this before putting an untrusted value into `href`/`src` or fetching it, so that
 * schemes such as `javascript:`, `data:` or `vbscript:` are never used.
 * Relative or unparsable values are rejected. Leading/trailing whitespace is ignored.
 *
 * @param value - The value to check.
 * @param protocols - Allowed schemes including the trailing colon (e.g. `'https:'`).
 */
export const isSafeUrl = (
  value: unknown,
  protocols: string[] = ['http:', 'https:']
): value is string => {
  if (typeof value !== 'string') {
    return false;
  }
  let url: URL;
  try {
    // No base URL: relative values throw and are rejected.
    url = new URL(value.trim());
  } catch {
    return false;
  }
  return protocols.includes(url.protocol);
};
