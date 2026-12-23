import test from 'node:test';
import assert from 'node:assert/strict';
import { measure } from './analytics.ts';
test('analytics defaults off and only sends event names and layout', () => {
  let value;
  globalThis.window = {
    localStorage: { getItem: () => value },
    matchMedia: () => ({ matches: true }),
  };
  try {
    measure('offer_click');
    assert.equal(window.dataLayer, undefined);
    value = 'yes';
    measure('search_submit', 'private search');
    measure('private search');
    value = 'no';
    measure('product_view');
    assert.deepEqual(window.dataLayer, [
      { event: 'search_submit', viewport: 'mobile' },
    ]);
  } finally {
    delete globalThis.window;
  }
});
