import type { Metadata } from 'next';
import { Fraunces, Source_Sans_3 } from 'next/font/google';
import type { ReactNode } from 'react';
import { MotionProvider } from '@/components/MotionProvider';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
});

const sourceSans = Source_Sans_3({
  subsets: ['latin'],
  variable: '--font-source-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Bangers and Mash — Buckinghamshire Touring Record',
  description:
    'A tradition to be preserved. Kevin and Roger’s touring record of bangers and mash across Buckinghamshire and the surrounding counties.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" className={`${fraunces.variable} ${sourceSans.variable}`}>
      <body className="min-h-screen bg-atlas-paper text-umber-800 antialiased">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
