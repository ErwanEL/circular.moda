import '@personal-hub/ui/styles.css';
import './dashboard.css';

export const metadata = {
  title: 'Moda Circular · Dashboard',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      {/* Chrome extensions can add attributes to body before hydration. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
