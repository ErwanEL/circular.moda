import { supabase, isSupabaseConfigured } from './supabase';
import type { ProductFilters } from './product-filters';
import { publicIdFromSlug } from './product-cache';
import { buildProductSlug } from './product-slug';
import type { Product } from './types';

type ImageSource = NonNullable<Product['Images']>[number];
type ProductRow = Partial<Omit<Product, 'id' | 'Images' | 'gender'>> & {
  id?: number | string;
  public_id?: string;
  owner?: number | string;
  name?: string;
  product_name?: string;
  sku?: string;
  price?: number;
  gender?: string | string[];
  Images?: ImageSource | ImageSource[];
  images?: ImageSource | ImageSource[];
};

function normalizeImages(value: ProductRow['images']): ImageSource[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return [value];
    }
  }
  return [value];
}

/**
 * Transforme un produit Supabase vers le format Product
 * Gère les différentes structures de colonnes possibles
 */
export function transformSupabaseToProduct(row: ProductRow): Product {
  // Gérer différents formats de noms de colonnes
  const productName = row['Product Name'] || row.product_name || row.name || '';
  const sku = row.SKU || row.sku || row.id?.toString() || '';
  const price = row.Price ?? row.price;
  const size = row.Size || row.size;
  const category = row.category;
  const stock = row.stock || row['Stock Levels'] || 1;
  const color = row.Color || row.color;
  const description = row.description || row.Description;
  const gender = Array.isArray(row.gender)
    ? row.gender
    : row.gender
      ? [row.gender]
      : [];

  const images = normalizeImages(row.Images || row.images);

  // Gérer User ID / owner
  let userId: string[] = [];
  if (row['User ID']) {
    userId = Array.isArray(row['User ID']) ? row['User ID'] : [row['User ID']];
  } else if (row.owner) {
    // Si owner est un ID numérique, le convertir en string
    userId = [String(row.owner)];
  }

  // Générer le slug au format: {name-slugified}-{public_id}
  // Exemple: "vestido-lino-verde-f1f881a3-a813-4633-951a-70cc2bdf559f"
  const slug = buildProductSlug(row) ?? '';

  return {
    id: row.id?.toString() || '',
    slug,
    SKU: sku,
    'Product Name': productName,
    Price: price,
    category,
    stock,
    color,
    Size: size,
    description,
    gender,
    'User ID': userId,
    Images: images,
    featured: row.featured === true,
  };
}

/** Cursor for pagination: (created_at, id) of the last item of the previous page */
export type ProductsPageCursor = { created_at: string; id: string };

/** Fetch all products flagged featured = true, newest first. */
export async function getFeaturedProductsFromSupabase(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('featured', true)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(transformSupabaseToProduct);
}

function escapeLikeValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_')
    .replace(/"/g, '\\"');
}

function buildSearchClause(value: string): string {
  const pattern = `"%${escapeLikeValue(value)}%"`;
  return [
    `name.ilike.${pattern}`,
    `sku.ilike.${pattern}`,
    `description.ilike.${pattern}`,
  ].join(',');
}

function buildCursorClause(cursor: ProductsPageCursor): string {
  return [
    `created_at.lt.${cursor.created_at}`,
    `and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`,
  ].join(',');
}

/**
 * Récupère une page de produits depuis Supabase (cursor-based pagination).
 * Retourne { products, nextCursor }; nextCursor est non null s'il reste des pages.
 */
export async function getProductsPageFromSupabase(
  limit: number,
  filters: ProductFilters = {},
  cursor?: ProductsPageCursor
): Promise<{ products: Product[]; nextCursor: ProductsPageCursor | null }> {
  if (!isSupabaseConfigured()) {
    return { products: [], nextCursor: null };
  }

  const pageSize = Math.max(1, Math.min(limit, 50));
  const take = pageSize + 1; // fetch one extra to detect hasNext

  try {
    let query = supabase.from('products').select('*');
    const logicalOrGroups: string[] = [];

    if (filters.query) {
      logicalOrGroups.push(`or(${buildSearchClause(filters.query)})`);
    }

    if (filters.category) {
      query = query.eq('category', filters.category);
    }

    if (filters.color) {
      query = query.eq('color', filters.color);
    }

    if (filters.gender) {
      query = query.eq('gender', filters.gender);
    }

    if (filters.size) {
      query = query.ilike('size', filters.size);
    }

    if (filters.priceMin !== undefined) {
      query = query.gte('price', filters.priceMin);
    }

    if (filters.priceMax !== undefined) {
      query = query.lte('price', filters.priceMax);
    }

    if (cursor) {
      // Rows "before" cursor: created_at < cursor.created_at OR (created_at = cursor.created_at AND id < cursor.id)
      logicalOrGroups.push(`or(${buildCursorClause(cursor)})`);
    }

    if (logicalOrGroups.length === 1) {
      query = query.or(logicalOrGroups[0].slice(3, -1));
    } else if (logicalOrGroups.length > 1) {
      const queryUrl = (query as unknown as { url: URL }).url;
      queryUrl.searchParams.set('and', `(${logicalOrGroups.join(',')})`);
    }

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(take);

    if (error) throw error;

    if (!data || data.length === 0) {
      return { products: [], nextCursor: null };
    }

    const hasMore = data.length > pageSize;
    const rows = hasMore ? data.slice(0, pageSize) : data;
    const products = rows.map(transformSupabaseToProduct);

    let nextCursor: ProductsPageCursor | null = null;
    if (hasMore && rows[rows.length - 1]) {
      const last = rows[rows.length - 1] as {
        created_at: string;
        id: string;
      };
      nextCursor = {
        created_at: String(last.created_at),
        id: String(last.id),
      };
    }

    return { products, nextCursor };
  } catch (error) {
    console.error('[Supabase] Failed to fetch products page:', error);
    throw new Error('No se pudo cargar el catálogo. Intentá nuevamente.');
  }
}

/**
 * Récupère tous les produits d'un vendeur (owner) depuis Supabase.
 */
export async function getProductsByOwnerFromSupabase(
  ownerId: number
): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('owner', ownerId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Supabase] Error fetching products by owner:', error);
      return [];
    }

    if (!data || data.length === 0) {
      return [];
    }

    return data.map(transformSupabaseToProduct);
  } catch (error) {
    console.error('[Supabase] Failed to fetch products by owner:', error);
    return [];
  }
}

/**
 * Récupère les IDs de vendeurs ayant au moins un produit.
 */
export async function getOwnerIdsWithProductsFromSupabase(): Promise<number[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const { data, error } = await supabase.from('products').select('owner');

    if (error) {
      console.error('[Supabase] Error fetching product owners:', error);
      return [];
    }

    if (!data || data.length === 0) {
      return [];
    }

    const ownerIds = new Set<number>();
    for (const row of data) {
      const owner = (row as { owner: number }).owner;
      if (typeof owner === 'number') {
        ownerIds.add(owner);
      }
    }

    return [...ownerIds].sort((a, b) => a - b);
  } catch (error) {
    console.error('[Supabase] Failed to fetch product owners:', error);
    return [];
  }
}

/**
 * Récupère tous les produits depuis Supabase (nouveaux uniquement)
 * Retourne un tableau vide si Supabase n'est pas configuré
 */
export async function getAllProductsFromSupabase(): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      return [];
    }

    // Transformer les données Supabase vers le format Product
    const products = data.map(transformSupabaseToProduct);
    return products;
  } catch (error) {
    console.error('[Supabase] Failed to fetch products:', error);
    throw new Error('No se pudo cargar el catálogo. Intentá nuevamente.');
  }
}

/** Only a successful empty lookup may result in a cached 404. */
export async function getProductBySlugFromSupabase(
  slug: string
): Promise<Product | null> {
  const publicId = publicIdFromSlug(slug);
  if (publicId) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('public_id', publicId)
      .maybeSingle();
    if (!error) return data ? transformSupabaseToProduct(data) : null;
    if (error.code !== '42703') throw error;
  }

  // Legacy deployments may still use a slug column.
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error && error.code !== '42703') throw error;
  return data ? transformSupabaseToProduct(data) : null;
}
