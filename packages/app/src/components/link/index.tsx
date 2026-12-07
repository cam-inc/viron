// eslint-disable-next-line no-restricted-imports
import { Link as I18nextLink } from 'gatsby-plugin-react-i18next';
import React, { ComponentProps, forwardRef } from 'react';
import { Props as BaseProps } from '@/components';
import { isLinkableURL } from '@/utils/url';

type Props = BaseProps &
  Pick<ComponentProps<typeof I18nextLink>, 'to' | 'language'>;

// Paths starting with `/` navigate within the app. Values that must not be treated as app paths
// (e.g. API response data in table cells) should be rendered with a plain `<a>` instead.
const Link = forwardRef<HTMLAnchorElement, Props>(
  ({ className = '', to, language, children, ...props }, ref) => {
    const isInternal = /^\/(?!\/)/.test(to);
    if (isInternal) {
      return (
        // TODO: 直す
        // @ts-expect-error
        <I18nextLink
          to={to}
          className={className}
          language={language}
          ref={ref}
          {...props}
        >
          {children}
        </I18nextLink>
      );
    } else if (isLinkableURL(to)) {
      return (
        <a href={to} className={className} target="_blank" ref={ref} {...props}>
          {children}
        </a>
      );
    } else {
      // Not an http, https or mailto URL: render without href so it is not a navigable link.
      return (
        <a className={className} ref={ref} {...props}>
          {children}
        </a>
      );
    }
  }
);

Link.displayName = 'Link';
export default Link;
