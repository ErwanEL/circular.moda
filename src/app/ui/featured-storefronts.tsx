import Image from 'next/image';
import Link from 'next/link';
import { HiChevronRight } from 'react-icons/hi2';
import { unstable_cache } from 'next/cache';
import { supabase } from '../lib/supabase';
import { signupUrl } from '../lib/helpers';
import { sellerPath } from '../lib/profile-identity';
import { PRODUCTS_ISR_SECONDS, PRODUCTS_TAG } from '../lib/product-cache';
import styles from './featured-storefronts.module.css';

const getShops = unstable_cache(async () => {
  const { data, error } = await supabase.from('users')
    .select('id,username,boutique_name,avatar_url,prendas:products!owner!inner(count)')
    .neq('username', '').neq('boutique_name', '').neq('avatar_url', '')
    .order('id', { ascending: false }).limit(4);
  if (error) throw error;
  return data;
}, ['home-featured-storefronts'], { revalidate: PRODUCTS_ISR_SECONDS, tags: ['featured-storefronts', PRODUCTS_TAG] });

export default async function FeaturedStorefronts({ compact = false }: { compact?: boolean }) {
  const shops = await getShops().catch(error => {
    console.error('[Featured storefronts]', error);
    return [];
  });
  if (!shops.length) return null;
  return (
    <section id="tiendas" aria-labelledby="tiendas-title" className={compact ? `${styles.section} ${styles.compact}` : styles.section}>
      <div className="mx-auto max-w-screen-xl px-4 lg:px-6">
        <h2 id="tiendas-title" className={compact ? 'mb-3 text-xl font-bold' : 'mb-6 text-4xl font-extrabold tracking-tight'}>Tiendas de la comunidad</h2>
        <ul className={styles.grid}>
          {shops.map(shop => (
            <li key={shop.id}>
              <Link href={sellerPath(shop)} className={styles.shop}>
                <Image src={shop.avatar_url} alt="" width={76} height={76} className={styles.logo} />
                <span>
                  <strong>{shop.boutique_name}</strong>
                  <small>@{shop.username}</small>
                  <span className={styles.count}>{shop.prendas[0].count} {shop.prendas[0].count === 1 ? 'prenda' : 'prendas'}</span>
                </span>
                <HiChevronRight aria-hidden="true" className={styles.chevron} />
              </Link>
            </li>
          ))}
        </ul>
        <div className={styles.invitation}>
          {!compact && <p><strong>Tu ropa también puede tener su propia tienda.</strong><br />Elegí un nombre, subí tu logo y compartí tus prendas con un solo enlace.</p>}
          <Link className={styles.cta} href={signupUrl('/me')}>Creá tu tienda</Link>
        </div>
      </div>
    </section>
  );
}
