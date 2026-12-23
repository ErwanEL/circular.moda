import type { Product } from './types';

export const siteOrigin = 'https://www.circular.moda';
export const discoverCategories = [
  'dresses',
  'jeans',
  'skirts',
  'shirts_and_tops',
  'pants',
];

export function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function productSchema(product: Product) {
  const url = siteOrigin + '/products/' + product.slug;
  const images = product.Images?.map((item) =>
    typeof item === 'string' ? item : item.url
  ).filter((src) => /^https:\/\//i.test(src));
  const stock = product.stock ?? product['Stock Levels'];
  const price = product.Price;
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product['Product Name'] || product.SKU,
    sku: product.SKU,
    description: product.description || product.Description || undefined,
    url,
    image: images?.length ? images : undefined,
    offers:
      typeof price === 'number' && Number.isFinite(price) && price > 0
        ? {
            '@type': 'Offer',
            url,
            price,
            priceCurrency: 'ARS',
            availability:
              typeof stock === 'number' && Number.isFinite(stock)
                ? 'https://schema.org/' + (stock > 0 ? 'InStock' : 'OutOfStock')
                : undefined,
          }
        : undefined,
  };
}

export function breadcrumb(name: string, url: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      ['Inicio', siteOrigin + '/'],
      ['Catálogo', siteOrigin + '/products'],
      [name, url],
    ].map(([label, item], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: label,
      item,
    })),
  };
}
