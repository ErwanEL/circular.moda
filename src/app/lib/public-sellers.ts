import type { SupabaseClient } from '@supabase/supabase-js';
import type { User } from './types';

export const cardFields =
  'id,public_id,name,price,sku,size,category,owner,images,featured';

export async function sellerRedirect(db: SupabaseClient, id: number) {
  const { data, error } = await db
    .from('users')
    .select('id,username')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// The registry includes former handles and reservations without an owner.
export async function publicSeller(
  db: SupabaseClient,
  username: string
): Promise<User | null> {
  const { data, error } = await db
    .from('seller_usernames')
    .select(
      'seller:users!owner_id(id,name,username,instagram_username,boutique_name,bio,neighborhood,avatar_url,pinned_product_ids)'
    )
    .eq('username', username)
    .maybeSingle<{ seller: (Omit<User, 'id'> & { id: number }) | null }>();
  if (error) throw error;
  const seller = data?.seller;
  return seller ? { ...seller, id: String(seller.id) } : null;
}

export async function publicShelf(db: SupabaseClient, owner: string) {
  // Count separately inside the same request so the seven-card limit never caps the badge.
  const { data, error } = await db
    .from('users')
    .select(
      `id,name,username,total:products!owner(count),items:products!owner(${cardFields})`
    )
    .eq('id', owner)
    .order('created_at', { referencedTable: 'items', ascending: false })
    .order('id', { referencedTable: 'items', ascending: false })
    .limit(7, { referencedTable: 'items' })
    .maybeSingle();
  if (error) throw error;
  return {
    user: data
      ? {
          id: String(data.id),
          name: data.name,
          username: data.username,
          productCount: data.total[0]?.count,
        }
      : null,
    items: data?.items ?? [],
  };
}
