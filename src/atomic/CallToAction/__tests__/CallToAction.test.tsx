/** @fileoverview CallToAction background image. */

import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

import CallToAction from '../index';

it('REGRESSION: keeps the image next to a style, whatever the file name', () => {
  const html = renderToStaticMarkup(
    <CallToAction
      title="Buy"
      backgroundImage="/images/photo (1).jpg"
      style={{ minHeight: 400 }}
    />
  );
  expect(html).toContain('url(&quot;/images/photo (1).jpg&quot;)');
  expect(html).toContain('min-height:400px');
});
