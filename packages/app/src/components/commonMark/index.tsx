import classnames from 'classnames';
import markdownit from 'markdown-it';
import React, { useMemo } from 'react';
import { Props as BaseProps } from '@/components';
import { CommonMark } from '@/types/oas';

// The `commonmark` preset enables raw HTML by default. OAS documents come from
// external endpoints, so raw HTML is disabled and rendered as escaped text.
const md = markdownit('commonmark', { html: false });

type Props = BaseProps & {
  data: CommonMark;
};
const _CommonMark: React.FC<Props> = ({ data, className = '' }) => {
  const parsedDescription = useMemo(
    () => ({ __html: md.render(data) }),
    [data]
  );

  return (
    <div
      className={classnames(`text-xs`, className)}
      dangerouslySetInnerHTML={parsedDescription}
    />
  );
};
export default _CommonMark;
