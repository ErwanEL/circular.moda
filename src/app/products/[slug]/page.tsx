import StructuredData from '../../ui/structured-data';
import { siteOrigin, productSchema, breadcrumb } from '../../lib/seo';
// src/app/products/[slug]/page.tsx
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { getProductIndex, getProductBySlug } from '../../lib/products';
import {
  getSellerOtherProducts,
  getSuggestedProducts,
} from '../../lib/helpers';
import { getSellerShelf, getRecommendations } from '../../lib/product-shelves';
import { detailSeconds } from '../../lib/product-cache';
import ProductDetail from '../../ui/product-detail';

/** Fallback ISR if the webhook misses an update. */
// Static ceiling. All data dependencies default to 3600 except explicit pilot IDs.
export const revalidate = 21600;

/** Allow new slugs to render on-demand after publication. */
export const dynamicParams = true;

/** Pre-render known slugs; new ones are generated on first request. */
export async function generateStaticParams() {
  const products = await getProductIndex();
  return products.map((p: { slug: string }) => ({ slug: p.slug }));
}

/** Dynamic metadata generation for each product */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: 'Producto no encontrado | circular.moda',
      description: 'El producto que buscas no está disponible.',
    };
  }

  const productName = product['Product Name'] || 'Producto';
  const title = `${productName} | circular.moda`;
  const productDescription = (
    product.description ?? product['Description']
  )?.trim();
  const description =
    productDescription ||
    `Descubre ${productName} en circular.moda. Moda circular y sostenible.`;

  // Get the first image if available
  const firstImage =
    product.Images && product.Images.length > 0 ? product.Images[0] : null;
  const imageUrl = firstImage
    ? typeof firstImage === 'string'
      ? firstImage
      : firstImage.url
    : '/roommates-fashion-fun_simple_compose.png'; // fallback image

  return {
    title,
    alternates: { canonical: `${siteOrigin}/products/${product.slug}` },
    description,
    openGraph: {
      title,
      description,
      images: [
        {
          url: imageUrl,
          alt: productName,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  };
}

/**
 * In Next 15, `params` is delivered **as a Promise**.
 * Await it before accessing any field to avoid the “sync-dynamic-apis” error.
 */
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params; // ✅ await first

  const product = await getProductBySlug(slug);
  if (!product) notFound(); // built-in 404

  const raw = product['User ID'];
  const owner = Array.isArray(raw) ? raw[0] : raw;
  const ttl = detailSeconds(slug, process.env.PRODUCT_ISR_PILOT_IDS);
  const [seller, recommendations] = await Promise.all([
    owner && /^[1-9]\d*$/.test(owner) ? getSellerShelf(owner, ttl) : null,
    getRecommendations(product.id, ttl),
  ]);
  const user = seller?.user;
  const sellerFirstName = user?.name
    ? user.name.split(' ')[0]?.trim() || user.name
    : null;

  const sellerProducts =
    user?.id && product.id
      ? getSellerOtherProducts(seller?.items ?? [], user.id, product.id, 6)
      : [];

  const suggestedProducts = product.id
    ? getSuggestedProducts(recommendations, product.id, 6)
    : [];

  const schema = productSchema(product);
  return (
    <>
      <StructuredData data={[schema, breadcrumb(schema.name, schema.url)]} />
      <ProductDetail
        product={product}
        user={user}
        sellerProducts={sellerProducts}
        sellerFirstName={sellerFirstName}
        suggestedProducts={suggestedProducts}
      />
    </>
  );
}
