import { Inter as FontSans, JetBrains_Mono as FontMono } from 'next/font/google';
import { Metadata } from 'next';
import './globals.css';

const sans = FontSans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const mono = FontMono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Obsidian Todo — Task Control',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#060608',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body style={{ backgroundColor: 'var(--bg-void)' }}>
        <div style={{ backgroundColor: 'var(--bg-void)', minHeight: '100dvh' }}>{children}</div>
      </body>
    </html>
  );
}
