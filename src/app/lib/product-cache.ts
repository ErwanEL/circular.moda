// App writes expire dependent pages immediately. The timer covers external edits.
export const PRODUCTS_ISR_SECONDS = 3600;
export const PRODUCT_PILOT_SECONDS = 21600;
export const FEATURED_TAG = 'products-featured';
export const PRODUCTS_TAG = 'products';
export const ALL_DETAILS_TAG = 'product-details';

export function publicIdFromSlug(slug: string) {
  return slug
    .match(/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i)?.[1]
    .toLowerCase();
}

// Aliases, a renamed product and its recommendations share one identity.
export function getProductTag(slug: string): string {
  return 'product:' + (publicIdFromSlug(slug) ?? slug);
}

export function getSellerTag(id: string | number) {
  return 'product-seller:' + id;
}

export function detailSeconds(slug: string, pilot = '') {
  const id = publicIdFromSlug(slug);
  return id &&
    pilot.split(',').some((value) => value.trim().toLowerCase() === id)
    ? PRODUCT_PILOT_SECONDS
    : PRODUCTS_ISR_SECONDS;
}

export function productOwner(record: unknown) {
  if (!record || typeof record !== 'object' || !('owner' in record))
    return null;
  const value = record.owner;
  return (typeof value === 'number' || typeof value === 'string') &&
    /^[1-9]\d*$/.test(String(value))
    ? String(value)
    : null;
}

export function productInvalidation(options: {
  slug?: string | null;
  oldSlug?: string | null;
  records?: unknown[];
  paths?: string[];
}) {
  const paths = new Set(['/products', '/sitemap.xml']);
  const tags = new Set([PRODUCTS_TAG]);
  const records = (options.records ?? []).filter((record) => record != null);
  const owners = records.map(productOwner);
  const slugs = [options.slug, options.oldSlug]
    .map((s) => s?.trim())
    .filter((s): s is string => Boolean(s));
  for (const slug of slugs) {
    paths.add('/products/' + slug);
    tags.add(getProductTag(slug));
  }
  // Incomplete external events must still invalidate previously rendered pages.
  if (
    !slugs.length ||
    slugs.some((slug) => !publicIdFromSlug(slug)) ||
    !owners.length ||
    owners.includes(null)
  ) {
    tags.add(ALL_DETAILS_TAG);
  }
  const knownUnfeatured =
    records.length > 0 &&
    records.every(
      (record) =>
        typeof record === 'object' &&
        'featured' in record &&
        record.featured === false
    );
  if (!knownUnfeatured || tags.has(ALL_DETAILS_TAG)) {
    paths.add('/');
    tags.add(FEATURED_TAG);
  }
  for (const owner of owners) {
    if (!owner) continue;
    tags.add(getSellerTag(owner));
    paths.add('/user/' + owner);
  }
  for (const path of options.paths ?? []) {
    if (typeof path === 'string' && path.trim().startsWith('/'))
      paths.add(path.trim());
  }
  return { paths: [...paths], tags: [...tags] };
}

// Each page shares a small batch of recommendation cards with other pages.
// Only UUIDs (no prices, names or images) can survive a targeted invalidation.
export function suggestionIds(pool: string[], productId: string) {
  if (pool.length <= 7) return pool;
  const start =
    ((Number.parseInt(productId, 10) || 0) % Math.ceil(pool.length / 7)) * 7;
  return [
    ...pool.slice(start, start + 7),
    ...pool.slice(0, Math.max(0, start + 7 - pool.length)),
  ];
}
