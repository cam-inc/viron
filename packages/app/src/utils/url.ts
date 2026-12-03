// Schemes that may be rendered as a clickable link (`<a href>`) in the UI.
const LINKABLE_PROTOCOLS = ['http:', 'https:', 'mailto:'];

/**
 * Returns true when the given value is an absolute URL that can be rendered as a link,
 * i.e. its scheme is http, https or mailto. Other values (e.g. `javascript:` URLs,
 * relative paths or unparsable strings) should be shown as plain text instead.
 * Leading/trailing whitespace is ignored.
 */
export const isLinkableUrl = (value: unknown): value is string => {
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
  return LINKABLE_PROTOCOLS.includes(url.protocol);
};
