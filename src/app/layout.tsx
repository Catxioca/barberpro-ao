import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BARBERPRO AO — SaaS para Barbearias em Angola',
  description:
    'Plataforma premium de marcações online, gestão de barbeiros, caixa e clientes para barbearias em Angola.',
};

export const viewport: Viewport = {
  themeColor: '#070707',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-AO" className="dark">
      <body className="min-h-screen bg-obsidian-950 text-white antialiased selection:bg-gold-500/30 selection:text-gold-100">
        {children}
      </body>
    </html>
  );
}
