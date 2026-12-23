import BuyingGuide from '../ui/buying-guide';
import Hero from '../ui/hero';
import Cta from '../ui/cta';
import VenderFacil from '../ui/vender-facil';
import { signupUrl } from '../lib/helpers';

const title = 'Cómo vender y comprar ropa usada | Circular.moda';
const description =
  'Conocé cómo publicar una prenda, contactar por WhatsApp y acordar el pago y la entrega en Buenos Aires.';
export const metadata = {
  title,
  description,
  alternates: { canonical: '/como-funciona' },
  openGraph: { title, description, url: '/como-funciona' },
};

export default function ComoFuncionaPage() {
  return (
    <>
      <Hero
        heading={'Cómo comprar y vender ropa usada'}
        description={
          'Publicá tu ropa en Buenos Aires o encontrá una prenda de segunda mano. Te ayudamos a contactar por WhatsApp.'
        }
      />
      <BuyingGuide />
      <VenderFacil
        cta={{
          text: 'Empezá a vender',
          link: signupUrl('/me/product/add'),
        }}
      />
      <Cta
        variant="centered"
        content={{
          heading: 'Te animás?',
          description:
            'Entrá con tu email y prepará las fotos, el talle y el precio.',
          button: {
            text: 'Empezá a vender',
            link: signupUrl('/me/product/add'),
          },
        }}
      />
    </>
  );
}
