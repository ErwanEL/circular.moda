import { unstable_cache } from 'next/cache';
import {
  ALL_DETAILS_TAG,
  getProductTag,
  getSellerTag,
  suggestionIds,
} from './product-cache';
import { supabase } from './supabase';
import { transformSupabaseToProduct } from './supabase-products';
import { cardFields, publicShelf } from './public-sellers';

// Seven records leave space to remove the open product from a six-card shelf.
export function getSellerShelf(owner: string, ttl: number) {
  return unstable_cache(
    async () => {
      const { user, items } = await publicShelf(supabase, owner);
      return { user, items: items.map(transformSupabaseToProduct) };
    },
    ['seller-shelf', owner, String(ttl)],
    { revalidate: ttl, tags: [ALL_DETAILS_TAG, getSellerTag(owner)] }
  )();
}

export async function getRecommendations(id: string, ttl: number) {
  // Never reuse stale card data from an expired selection. Deleted UUIDs
  // simply disappear from the fresh batch, even before the pool refreshes.
  const pool = await unstable_cache(
    async () => {
      const { data, error } = await supabase
        .from('products')
        .select('public_id')
        .order('public_id')
        .limit(1000);
      if (error) throw error;
      return (data ?? []).map((row) => row.public_id as string).filter(Boolean);
    },
    ['suggestion-ids', String(ttl)],
    { revalidate: ttl, tags: [ALL_DETAILS_TAG] }
  )();
  const ids = suggestionIds(pool, id);
  if (!ids.length) return [];
  return unstable_cache(
    async () => {
      const { data, error } = await supabase
        .from('products')
        .select(cardFields)
        .in('public_id', ids);
      if (error) throw error;
      return (data ?? []).map(transformSupabaseToProduct);
    },
    ['suggestion-cards', String(ttl), ...ids],
    {
      revalidate: ttl,
      tags: [ALL_DETAILS_TAG, ...ids.map(getProductTag)],
    }
  )();
}
