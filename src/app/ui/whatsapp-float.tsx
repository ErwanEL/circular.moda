import { FaWhatsapp } from 'react-icons/fa6';

export default function WhatsappFloat() {
  return (
    <a
      href="https://wa.me/5491125115030?text=Hola%20Circular.moda%20tengo%20una%20pregunta:"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Consultar a Circular por WhatsApp"
      className="whatsapp-support fixed right-6 bottom-6 z-50 hidden lg:flex items-center justify-center rounded-full bg-green-500 p-4 text-white shadow-lg transition-colors duration-200 hover:bg-green-600"
    >
      <FaWhatsapp className="h-7 w-7" />
    </a>
  );
}
