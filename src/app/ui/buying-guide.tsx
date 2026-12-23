import Link from 'next/link';

const advice: Record<string, string> = {
  dresses:
    'Compará el largo desde el hombro, el ancho de busto y la cintura con un vestido que te quede bien. Si tiene cierre, pedí una foto de ese detalle.',
  jeans:
    'Pedí el ancho de cintura, el tiro y el largo de entrepierna. Preguntá si el denim tiene elastano y revisá el desgaste en rodillas y bolsillos.',
  skirts:
    'Preguntá por el ancho de cintura, el largo y el tipo de cierre. Si la tela es liviana, consultá si tiene forro.',
  shirts_and_tops:
    'Compará el ancho de axila a axila y el largo de la prenda. Pedí fotos del cuello y los puños para ver el uso.',
  pants:
    'Compará cintura, cadera, tiro y entrepierna con un pantalón tuyo. Preguntá si el largo está ajustado con un dobladillo.',
};

export function CategoryGuide({ category }: { category?: string }) {
  const tip = category && advice[category];
  if (typeof tip !== 'string') return null;
  return (
    <details className="shopping-guide">
      <summary>Cómo elegir el talle y revisar el estado</summary>
      <p>{tip}</p>
    </details>
  );
}

const questions = [
  [
    '¿Cómo compro ropa usada en Buenos Aires?',
    'Buscá por categoría, precio o talle. Abrí la ficha, mirá las fotos y visitá la tienda de quien publica. Antes de decidir, pedí medidas, detalles de uso y la zona de entrega.',
  ],
  [
    '¿Quién recibe mi WhatsApp?',
    'El primer mensaje va a Circular.moda. Podés revisarlo antes de enviarlo. Con tu autorización compartimos tu nombre y WhatsApp con la persona vendedora para que puedan conversar. Una consulta no reserva la prenda.',
  ],
  [
    '¿Cuánto cobra Circular?',
    'Circular no cobra comisión por la venta. El precio de la prenda figura en pesos argentinos. Preguntá si el medio de pago o el envío tiene algún costo adicional y acuerden quién lo paga.',
  ],
  [
    '¿Cómo coordinamos la entrega en CABA o el Gran Buenos Aires?',
    'Confirmá primero en qué barrio está la prenda y si la otra persona llega a tu zona. Acuerden por escrito la fecha, el lugar o el método de envío y el costo total.',
  ],
  [
    '¿Cómo me cuido al comprar o vender?',
    'El pago y la entrega se coordinan entre ustedes. Circular no procesa el pago en este recorrido. Aclaren antes si aceptan cambios. Para una entrega en persona, elijan un lugar público. Verificá la acreditación en tu cuenta antes de entregar la prenda.',
  ],
  [
    '¿Necesito una cuenta para publicar?',
    'Sí. Usá tu email para entrar, completá tu perfil con nombre y WhatsApp y cargá tu prenda. Elegí una foto de portada, agregá medidas y mostrá cualquier detalle de uso. Podés editar la publicación desde tu cuenta.',
  ],
];
export default function BuyingGuide() {
  return (
    <section
      className="shopping-guide"
      aria-labelledby="guide-title"
      id="comprar"
    >
      <h2 id="guide-title" className="text-2xl font-bold">
        Compras, pagos y entregas
      </h2>
      {questions.map(([question, answer]) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
      <nav className="catalog-links" aria-label="Explorar prendas">
        <Link href="/products">Ver el catálogo</Link>
        <Link prefetch={false} href="/products?category=dresses">
          Buscar vestidos
        </Link>
      </nav>
    </section>
  );
}
