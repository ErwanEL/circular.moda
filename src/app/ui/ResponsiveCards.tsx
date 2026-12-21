'use client';
import type { ProductCard } from '../lib/helpers';
import Cards from './cards';
import useIsMobile from '../lib/helpers/useIsMobile';

export default function ResponsiveCards({
  products,
}: {
  products: ProductCard[];
}) {
  const isMobile = useIsMobile();
  return <Cards products={isMobile ? products.slice(0, 6) : products} />;
}
