import Link from 'next/link';
import { getCategoryLabel } from '../lib/product-option-labels';
import {
  getFeaturedProductsList,
  getProductFilterOptions,
  getProductsPage,
  PRODUCTS_PAGE_SIZE,
} from '../lib/products';
import { transformProductsToCards } from '../lib/helpers';
import {
  countActiveProductFacetFilters,
  normalizeProductFiltersInput,
  resolveProductFiltersAgainstOptions,
  serializeProductFilters,
} from '../lib/product-filters';
import ProductsGridInfinite from './components/products-grid-infinite';
import ProductsFilters from './components/products-filters';
import FeaturedProducts from './components/featured-products';
import InstagramFollowBanner from '../ui/instagram-follow-banner';

/** Fallback ISR if the webhook misses an update. */
// Keep this literal in sync with PRODUCTS_ISR_SECONDS (Next.js static analysis).
export const revalidate = 3600;

function encodeNextCursor(
  cursor: { created_at: string; id: string } | null
): string | null {
  if (!cursor) return null;
  return Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64');
}

type ProductsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function loadCatalogue({ searchParams }: ProductsPageProps) {
  const resolvedSearchParams = await searchParams;
  const rawFilters = normalizeProductFiltersInput({
    q: resolvedSearchParams.q,
    category: resolvedSearchParams.category,
    color: resolvedSearchParams.color,
    gender: resolvedSearchParams.gender,
    size: resolvedSearchParams.size,
    priceMin: resolvedSearchParams.priceMin,
    priceMax: resolvedSearchParams.priceMax,
  });
  const filterOptions = await getProductFilterOptions();
  const activeFilters = resolveProductFiltersAgainstOptions(
    rawFilters,
    filterOptions
  );
  const { products, nextCursor } = await getProductsPage({
    limit: PRODUCTS_PAGE_SIZE,
    ...activeFilters,
  });
  const initialCards = transformProductsToCards(products);
  const initialNextCursor = encodeNextCursor(nextCursor);
  const gridKey = serializeProductFilters(activeFilters);
  const browsing =
    !activeFilters.query && !countActiveProductFacetFilters(activeFilters);
  const featuredCards = browsing
    ? transformProductsToCards(await getFeaturedProductsList())
    : [];
  const categories = [
    'dresses',
    'jeans',
    'skirts',
    'shirts_and_tops',
    'pants',
  ].filter((category) => filterOptions.categories.includes(category));

  return {
    activeFilters,
    filterOptions,
    browsing,
    categories,
    featuredCards,
    gridKey,
    initialCards,
    initialNextCursor,
  };
}
export default async function ProductsPage(props: ProductsPageProps) {
  const data = await loadCatalogue(props).catch((error) => {
    console.error('Catalogue indisponible', error);
    return null;
  });
  if (!data)
    return (
      <section role="alert" className="py-12 text-center">
        <h1>No pudimos cargar las prendas</h1>
        <Link href="/products" className="underline">
          Volver al catálogo
        </Link>
      </section>
    );
  const {
    activeFilters,
    filterOptions,
    browsing,
    categories,
    featuredCards,
    gridKey,
    initialCards,
    initialNextCursor,
  } = data;
  return (
    <section className="py-6 antialiased md:py-8">
      <div className="mx-auto max-w-screen-xl px-4 2xl:px-0">
        <h1 className="mb-4 text-2xl font-bold">Ropa de segunda mano</h1>

        <ProductsFilters
          activeFilters={activeFilters}
          categories={filterOptions.categories}
          colors={filterOptions.colors}
          genders={filterOptions.genders}
        />

        {browsing && (
          <>
            {categories.length > 0 && (
              <nav aria-label="Categorías destacadas" className="catalog-links">
                {categories.map((category) => (
                  <Link
                    key={category}
                    href={'/products?category=' + category}
                    prefetch={false}
                  >
                    {getCategoryLabel(category)}
                  </Link>
                ))}
              </nav>
            )}
            <FeaturedProducts cards={featuredCards} />
            <InstagramFollowBanner className="mb-6" />
          </>
        )}
        <div className="mt-6">
          <ProductsGridInfinite
            key={gridKey}
            initialCards={initialCards}
            initialNextCursor={initialNextCursor}
            pageSize={PRODUCTS_PAGE_SIZE}
            activeFilters={activeFilters}
          />
        </div>
      </div>
    </section>
  );
}
