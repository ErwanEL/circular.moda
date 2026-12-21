import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { resizeProductImage } from './resize-product-image.ts';

function photo(width, height) {
  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 60, g: 100, b: 150, alpha: 0.5 },
    },
  });
}

test('preserves alpha and resizes without enlarging', async () => {
  const image = await photo(600, 300).png().toBuffer();
  const output = await resizeProductImage(image, 300);
  const { width, height, format, hasAlpha } = await sharp(output).metadata();
  assert.deepEqual([width, height, format, hasAlpha], [300, 150, 'webp', true]);
  const thumb = await resizeProductImage(image, 80, 80);
  assert.equal((await sharp(thumb).metadata()).height, 40);
  assert.equal(await resizeProductImage(output, undefined, 800), output);
});

test('rotates EXIF 6 landscapes once but leaves already upright portraits alone', async () => {
  for (const [width, height] of [
    [600, 300],
    [300, 600],
  ]) {
    const image = await photo(width, height)
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    const output = await resizeProductImage(image, undefined, 800);
    const meta = await sharp(output).metadata();
    assert.deepEqual(
      [meta.width, meta.height, meta.orientation],
      [300, 600, undefined]
    );
  }
});
