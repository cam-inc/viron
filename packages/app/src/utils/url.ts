// Schemes that may be rendered as a clickable link (`<a href>`) in the UI.
const LINKABLE_PROTOCOLS = ['http:', 'https:', 'mailto:'];

/**
 * Returns true when the given value is an absolute URL that can be rendered as a link,
 * i.e. its scheme is http, https or mailto. Other values (e.g. `javascript:` URLs,
 * relative paths or unparsable strings) should be shown as plain text instead.
 * Leading/trailing whitespace is stripped by the URL parser, as browsers do for `href`.
 */
export const isLinkableURL = (value: string): boolean => {
  try {
    // No base URL: relative values throw and are rejected.
    return LINKABLE_PROTOCOLS.includes(new URL(value).protocol);
  } catch {
    return false;
  }
};
