import { unstable_cache } from 'next/cache';
import {
  ALL_DETAILS_TAG,
  getProductTag,
  getSellerTag,
  suggestionIds,
} from './product-cache';
import { supabase } from './supabase';
import { transformSupabaseToProduct } from './supabase-products';

const fields =
  'id,public_id,name,price,sku,size,category,owner,images,featured';

// Seven records leave space to remove the open product from a six-card shelf.
export function getSellerShelf(owner: string, ttl: number) {
  return unstable_cache(
    async () => {
      const [profile, listings] = await Promise.all([
        supabase
          .from('users')
          .select('id,name,username')
          .eq('id', owner)
          .maybeSingle(),
        supabase
          .from('products')
          .select(fields, { count: 'exact' })
          .eq('owner', owner)
          .order('created_at', { ascending: false })
          .limit(7),
      ]);
      if (profile.error) throw profile.error;
      if (listings.error) throw listings.error;
      return {
        user: profile.data
          ? {
              ...profile.data,
              id: String(profile.data.id),
              productCount: listings.count ?? undefined,
            }
          : null,
        items: (listings.data ?? []).map(transformSupabaseToProduct),
      };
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
        .select(fields)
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
