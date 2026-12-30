import assert from 'node:assert/strict';
import test from 'node:test';
import { storefrontShareImage } from './storefront-share.ts';

test('uses the uploaded storefront photo for social sharing', () => {
  assert.equal(
    storefrontShareImage('https://images.example.com/storefront.webp'),
    'https://images.example.com/storefront.webp'
  );
});

test('uses a public fallback when the storefront has no photo', () => {
  assert.equal(storefrontShareImage(null), '/woman-in-red.png');
  assert.equal(storefrontShareImage('  '), '/woman-in-red.png');
});
