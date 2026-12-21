import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { buildProductSlug } from './product-slug';
import type { Product } from './types';
import {
  type ProductFilterOptions,
  type ProductFilters,
  resolveProductFiltersAgainstOptions,
  serializeProductFilters,
} from './product-filters';
import {
  getProductTag,
  ALL_DETAILS_TAG,
  FEATURED_TAG,
  detailSeconds,
  publicIdFromSlug,
  PRODUCTS_ISR_SECONDS,
  PRODUCTS_TAG,
} from './product-cache';
import { isSupabaseConfigured, supabase } from './supabase';
import {
  type ProductsPageCursor,
  getAllProductsFromSupabase,
  getFeaturedProductsFromSupabase,
  getProductsPageFromSupabase,
  getProductBySlugFromSupabase,
} from './supabase-products';

// The sitemap and build only need public paths, never descriptions or photos.
export const getProductIndex = unstable_cache(
  async () => {
    const entries: { slug: string; owner: number | null }[] = [];
    const size = 500;
    for (let start = 0; ; start += size) {
      const { data, error } = await supabase
        .from('products')
        .select('id,public_id,name,sku,owner')
        .order('id', { ascending: false })
        .range(start, start + size - 1);
      if (error) throw error;
      for (const row of data ?? []) {
        const slug = buildProductSlug(row);
        if (slug) entries.push({ slug, owner: row.owner });
      }
      if (!data || data.length < size) return entries;
    }
  },
  ['product-paths'],
  { revalidate: PRODUCTS_ISR_SECONDS, tags: [PRODUCTS_TAG] }
);

export async function getAllProducts(): Promise<Product[]> {
  return unstable_cache(
    async () => getAllProductsFromSupabase(),
    ['products', 'all'],
    {
      revalidate: PRODUCTS_ISR_SECONDS,
      tags: [PRODUCTS_TAG],
    }
  )();
}

/** Products flagged featured = true (curated). Shared by the homepage and listing. */
export async function getFeaturedProductsList(): Promise<Product[]> {
  return unstable_cache(
    async () => getFeaturedProductsFromSupabase(),
    ['products', 'featured-v2'],
    {
      revalidate: PRODUCTS_ISR_SECONDS,
      tags: [FEATURED_TAG],
    }
  )();
}

/** Page size and max for products list (keep in sync with API cap) */
export const PRODUCTS_PAGE_SIZE = 20;
export const PRODUCTS_PAGE_MAX = 50;

export type GetProductsPageOptions = ProductFilters & {
  limit: number;
  cursor?: ProductsPageCursor;
};

function normalizeLookupValues(values: string[]): string[] {
  const dedupedValues = new Map<string, string>();

  for (const value of values) {
    const normalizedValue = value.trim();
    if (normalizedValue === '') {
      continue;
    }

    const key = normalizedValue.toLocaleLowerCase();
    if (!dedupedValues.has(key)) {
      dedupedValues.set(key, normalizedValue);
    }
  }

  return [...dedupedValues.values()].sort((left, right) =>
    left.localeCompare(right, undefined, { sensitivity: 'base' })
  );
}

async function getLookupValues(
  table: 'categories' | 'colors' | 'genders',
  column: 'category' | 'color' | 'gender'
): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from(table)
      .select(column)
      .order(column, { ascending: true });

    if (error) throw error;

    return normalizeLookupValues(
      (data ?? [])
        .map((row) => (row as Record<string, unknown>)[column])
        .filter((value): value is string => typeof value === 'string')
    );
  } catch (error) {
    console.error(`[Supabase] Failed to fetch ${table}:`, error);
    throw new Error('No se pudieron cargar los filtros. Intentá nuevamente.');
  }
}

export async function getProductCategories(): Promise<string[]> {
  return unstable_cache(
    async () => getLookupValues('categories', 'category'),
    ['products', 'filters', 'categories'],
    {
      revalidate: PRODUCTS_ISR_SECONDS,
      tags: [PRODUCTS_TAG],
    }
  )();
}

export async function getProductColors(): Promise<string[]> {
  return unstable_cache(
    async () => getLookupValues('colors', 'color'),
    ['products', 'filters', 'colors'],
    {
      revalidate: PRODUCTS_ISR_SECONDS,
      tags: [PRODUCTS_TAG],
    }
  )();
}

export async function getProductGenders(): Promise<string[]> {
  return unstable_cache(
    async () => getLookupValues('genders', 'gender'),
    ['products', 'filters', 'genders'],
    {
      revalidate: PRODUCTS_ISR_SECONDS,
      tags: [PRODUCTS_TAG],
    }
  )();
}

export async function getProductFilterOptions(): Promise<ProductFilterOptions> {
  const [categories, colors, genders] = await Promise.all([
    getProductCategories(),
    getProductColors(),
    getProductGenders(),
  ]);

  return { categories, colors, genders };
}

export async function resolveProductFilters(
  filters: ProductFilters
): Promise<ProductFilters> {
  const options = await getProductFilterOptions();
  return resolveProductFiltersAgainstOptions(filters, options);
}

/**
 * Fetch a page of products (cursor-based). Use for infinite scroll.
 * Returns { products, nextCursor }; nextCursor is null when no more pages.
 */
export async function getProductsPage(
  options: GetProductsPageOptions
): Promise<{ products: Product[]; nextCursor: ProductsPageCursor | null }> {
  const safeLimit = Math.max(1, Math.min(options.limit, PRODUCTS_PAGE_MAX));
  const cursorKey = options.cursor
    ? `${options.cursor.created_at}:${options.cursor.id}`
    : 'first-page';
  const filters: ProductFilters = {
    query: options.query,
    category: options.category,
    color: options.color,
    gender: options.gender,
    size: options.size,
    priceMin: options.priceMin,
    priceMax: options.priceMax,
  };
  const filterKey = serializeProductFilters(filters);

  return unstable_cache(
    async () => getProductsPageFromSupabase(safeLimit, filters, options.cursor),
    ['products', 'page', String(safeLimit), cursorKey, filterKey],
    {
      revalidate: PRODUCTS_ISR_SECONDS,
      tags: [PRODUCTS_TAG],
    }
  )();
}

// Metadata and page share the same lookup, including on a cold miss.
export const getProductBySlug = cache(
  async (slug: string): Promise<Product | null> => {
    const key = publicIdFromSlug(slug) ?? slug.trim();
    if (!key) return null;
    const ttl = detailSeconds(key, process.env.PRODUCT_ISR_PILOT_IDS);
    return unstable_cache(
      async () => getProductBySlugFromSupabase(key),
      ['product-detail-v2', key, String(ttl)],
      { revalidate: ttl, tags: [ALL_DETAILS_TAG, getProductTag(key)] }
    )();
  }
);

// Utility function to check if products data is available
export async function isProductsDataAvailable(): Promise<boolean> {
  try {
    const products = await getAllProducts();
    return products.length > 0;
  } catch {
    return false;
  }
}

// Utility function to get products count
export async function getProductsCount(): Promise<number> {
  try {
    const products = await getAllProducts();
    return products.length;
  } catch {
    return 0;
  }
}
