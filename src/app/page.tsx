import StructuredData from './ui/structured-data';
import { siteOrigin } from './lib/seo';
import FeaturedStorefronts from './ui/featured-storefronts';
import Hero from './ui/hero';
import Cta from './ui/cta';
import Features from './ui/features';
import VenderFacil from './ui/vender-facil';
import { getFeaturedProductsList } from './lib/products';
import ResponsiveCards from './ui/ResponsiveCards';
import SocialShare from './ui/social-share';
import LeadMagnet from './ui/lead-magnet';
import { getFeaturedProducts, signupUrl } from './lib/helpers';
import InstagramFollowBanner from './ui/instagram-follow-banner';

export const metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const products = getFeaturedProducts(await getFeaturedProductsList(), 8);

  return (
    <main>
      <StructuredData
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'Circular.moda',
            url: siteOrigin + '/',
            sameAs: ['https://www.instagram.com/circular_punto_moda/'],
          },
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Circular.moda',
            url: siteOrigin + '/',
            inLanguage: 'es-AR',
          },
        ]}
      />
      <Hero />
      <VenderFacil
        cta={{
          text: 'Empezá a vender',
          link: signupUrl('/me/product/add'),
        }}
      />
      <Features />
      <div className="mx-auto max-w-screen-xl px-4 py-4 lg:px-6">
        <InstagramFollowBanner />
      </div>
      <ResponsiveCards products={products} />
      <FeaturedStorefronts />
      <LeadMagnet />
      <SocialShare url={siteOrigin + '/'} />
      <Cta
        variant="centered"
        content={{
          heading: 'Vaciá tu armario sin perder más tiempo',
          description:
            'Entrá con tu email, completá tu perfil y subí las fotos de tu prenda.',
          button: {
            text: 'Vacío mi armario',
            link: signupUrl('/me/product/add'),
          },
        }}
      />
    </main>
  );
}
