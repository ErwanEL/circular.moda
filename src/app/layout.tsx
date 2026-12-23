import { siteOrigin } from './lib/seo';
import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';

import './globals.css';

import Header from './ui/header';
import Footer from './ui/footer';
import WhatsappFloat from './ui/whatsapp-float';
import { PwaInstallProvider } from './ui/pwa-install-provider';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  applicationName: 'Circular Moda',
  title: 'Vende tu ropa usada en Buenos Aires fácil y rápido | circular.moda',
  description:
    'Vendé tu ropa usada fácil y rápido con circular.moda en Buenos Aires. Publicá fotos y precios desde tu cuenta. Coordiná por WhatsApp sin comisión de Circular.',
  openGraph: {
    title: 'Vende tu ropa usada en Buenos Aires fácil y rápido | circular.moda',
    description:
      'Circular.moda • Mercado de ropa de segunda mano para Buenos Aires',
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Circular',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#6e9a4f',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-AR">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <PwaInstallProvider>
          <a href="#contenido" className="skip-content">
            Saltar al contenido
          </a>
          <Header />
          <div id="contenido" tabIndex={-1}>
            {children}
          </div>
          <WhatsappFloat />
          {/* <Popup /> */}
          <Footer />
        </PwaInstallProvider>
      </body>
    </html>
  );
}
