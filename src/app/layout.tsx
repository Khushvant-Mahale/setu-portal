import type { Metadata } from 'next';
import { Nunito_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import { GoogleTranslate } from '@/components/google-translate';

const nunitoSans = Nunito_Sans({
  subsets: ['latin'],
  variable: '--font-primary',
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: 'Setu Portal | Maharashtra E-Seva',
  description: 'A clean multi-role e-seva portal for citizens, assisted centers, processors, and administrators.',
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
    shortcut: ['/favicon.svg'],
    apple: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${nunitoSans.variable} antialiased`} suppressHydrationWarning>
        {children}
        <GoogleTranslate />
      </body>
    </html>
  );
}
