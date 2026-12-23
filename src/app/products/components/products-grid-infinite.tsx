'use client';
import { measure, recordResults } from '@/app/lib/analytics';

import Link from 'next/link';
import {
  getCategoryLabel,
  getColorLabel,
  getGenderLabel,
} from '../../lib/product-option-labels';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import {
  countActiveProductFacetFilters,
  type ProductFilters,
  writeProductFiltersToSearchParams,
} from '../../lib/product-filters';
import useIsMobile from '../../lib/helpers/useIsMobile';
import { transformProductsToCards, type ProductCard } from '../../lib/helpers';
import type { Product } from '../../lib/types';
import Card from '../../ui/card';
import CatalogueNewsletterCard from '../../ui/catalogue-newsletter-card';
import AffiliateProductCard from '../../ui/affiliate-product-card';
import {
  AFFILIATE_PRODUCTS,
  AFFILIATE_DISPLAY,
} from '../../lib/affiliate-products';

const DESKTOP_LEAD_MAGNET_START = 6;
const DESKTOP_LEAD_MAGNET_STEP = 12;
const MOBILE_LEAD_MAGNET_START = 8;
const MOBILE_LEAD_MAGNET_STEP = 16;

type ProductsPagePayload = {
  products: Product[];
  nextCursor: string | null;
  hasMore: boolean;
};

type Props = {
  initialCards: ProductCard[];
  initialNextCursor: string | null;
  pageSize: number;
  activeFilters: ProductFilters;
};

export default function ProductsGridInfinite({
  initialCards,
  initialNextCursor,
  pageSize,
  activeFilters,
}: Props) {
  const tracked = useRef(false);
  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;
    measure('catalog_view');
    if (countActiveProductFacetFilters(activeFilters)) measure('filter_result');
    recordResults(initialCards.length === 0);
  }, [activeFilters, initialCards.length]);
  const { query, category, gender, color, size, priceMin, priceMax } =
    activeFilters;
  const summary = [
    query && '“' + query + '”',
    category && getCategoryLabel(category),
    gender && getGenderLabel(gender),
    color && getColorLabel(color),
    size && 'Talle ' + size,
    priceMin !== undefined && 'Desde $' + priceMin,
    priceMax !== undefined && 'Hasta $' + priceMax,
  ]
    .filter(Boolean)
    .join(' · ');
  const isMobile = useIsMobile();
  const [cards, setCards] = useState<ProductCard[]>(initialCards);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialNextCursor
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCards(initialCards);
    setNextCursor(initialNextCursor);
    setLoading(false);
    setError(null);
  }, [initialCards, initialNextCursor]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loading) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        limit: String(pageSize),
        cursor: nextCursor,
      });
      writeProductFiltersToSearchParams(params, activeFilters);
      const url = `/api/products?${params.toString()}`;
      const res = await fetch(url);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body?.message as string) || `HTTP ${res.status}`);
      }
      const data = (await res.json()) as ProductsPagePayload;
      const newCards = transformProductsToCards(data.products);
      setCards((prev) => [...prev, ...newCards]);
      setNextCursor(data.nextCursor);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [activeFilters, nextCursor, loading, pageSize]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (
          entry?.isIntersecting &&
          nextCursor != null &&
          !loading &&
          error == null
        ) {
          loadMore();
        }
      },
      { rootMargin: '200px', threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [nextCursor, loading, error, loadMore]);

  function shouldRenderLeadMagnetBeforeIndex(index: number): boolean {
    const start = isMobile
      ? MOBILE_LEAD_MAGNET_START
      : DESKTOP_LEAD_MAGNET_START;
    const step = isMobile ? MOBILE_LEAD_MAGNET_STEP : DESKTOP_LEAD_MAGNET_STEP;

    return index >= start && (index - start) % step === 0;
  }

  // Returns the sponsored affiliate product to render before a given organic
  // card index, or null. Conservative cadence (see AFFILIATE_DISPLAY): first
  // card after `start` organic cards, then one every `step`, rotating through
  // the affiliate list. Suppressed until enough catalogue products are loaded.
  function affiliateProductBeforeIndex(index: number) {
    const { start, step, minProducts } = AFFILIATE_DISPLAY;
    if (AFFILIATE_PRODUCTS.length === 0 || cards.length < minProducts) {
      return null;
    }
    if (index < start || (index - start) % step !== 0) {
      return null;
    }
    const occurrence = (index - start) / step;
    return AFFILIATE_PRODUCTS[occurrence % AFFILIATE_PRODUCTS.length];
  }

  return (
    <>
      {summary && (
        <p className="catalog-summary" aria-live="polite">
          {summary}
        </p>
      )}
      <div className="mb-4 grid items-stretch gap-x-4 gap-y-8 sm:grid-cols-2 md:mb-8 xl:grid-cols-4">
        {cards.map((cardData, index) => {
          const affiliateProduct = affiliateProductBeforeIndex(index);
          return (
            <Fragment key={cardData.href}>
              {shouldRenderLeadMagnetBeforeIndex(index) && (
                <CatalogueNewsletterCard />
              )}
              {affiliateProduct && (
                <AffiliateProductCard product={affiliateProduct} />
              )}
              <Card {...cardData} />
            </Fragment>
          );
        })}
      </div>
      {cards.length === 0 && !loading && (
        <div
          role="status"
          className="rounded-3xl border border-dashed border-gray-300 py-12 text-center dark:border-gray-700"
        >
          <p className="text-gray-500 dark:text-gray-400">
            No encontramos productos con los criterios seleccionados.
          </p>
          <div className="catalog-links">
            {query && countActiveProductFacetFilters(activeFilters) > 0 && (
              <Link
                prefetch={false}
                href={{ pathname: '/products', query: { q: query } }}
              >
                Quitar filtros
              </Link>
            )}
            <Link prefetch={false} href="/products">
              Ver todas las prendas
            </Link>
          </div>
        </div>
      )}
      <div
        ref={sentinelRef}
        className="flex min-h-[120px] items-center justify-center"
        aria-hidden
      >
        {loading && (
          <div
            className="flex justify-center py-8"
            role="status"
            aria-label="Cargando más productos"
          >
            <svg
              className="h-8 w-8 animate-spin text-gray-400"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </div>
        )}
      </div>
      {error && (
        <div className="py-6 text-center">
          <p className="mb-2 text-sm text-red-600 dark:text-red-400">{error}</p>
          <button
            type="button"
            onClick={() => {
              setError(null);
              loadMore();
            }}
            className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
          >
            Reintentar
          </button>
        </div>
      )}
    </>
  );
}
