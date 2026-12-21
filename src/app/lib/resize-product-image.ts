import sharp from 'sharp';

export async function resizeProductImage(
  input: Buffer,
  width?: number,
  height?: number
) {
  let pipeline = sharp(input);
  const meta = await pipeline.metadata();
  // Some older portrait files have a stale EXIF quarter-turn tag.
  const orientation = meta.orientation ?? 1;
  const rotate =
    orientation >= 5 && orientation <= 8 && meta.width > meta.height;
  if (rotate) pipeline = pipeline.autoOrient();
  if (
    meta.format === 'webp' &&
    orientation === 1 &&
    (!width || meta.width <= width) &&
    (!height || meta.height <= height)
  ) {
    return input;
  }
  return pipeline
    .resize(width, height, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84, effort: 1 })
    .toBuffer();
}
