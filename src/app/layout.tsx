import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { RoomProvider } from '@/contexts/RoomContext';
import { Toaster } from 'sonner';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

import { PWARegister } from '@/components/layout/PWARegister';

export const metadata: Metadata = {
  title: 'RoomSync — Pay Equally. Settle Fairly.',
  description:
    'The smartest expense splitting app for hostel students, PG residents, and flat-sharers. Split bills, manage tasks, and settle debts effortlessly.',
  manifest: '/manifest.json',
  keywords: ['expense splitting', 'roommate app', 'bill sharing', 'hostel', 'flat sharing'],
  authors: [{ name: 'RoomSync' }],
  creator: 'RoomSync',
  applicationName: 'RoomSync',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'RoomSync',
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    title: 'RoomSync — Pay Equally. Settle Fairly.',
    description: 'The smartest expense splitting app for roommates.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#22C55E',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body className="font-sans antialiased">
        <AuthProvider>
          <RoomProvider>
            <PWARegister />
            {children}
            <Toaster
              position="top-center"
              richColors
              closeButton
              toastOptions={{
                style: {
                  borderRadius: '12px',
                  fontFamily: 'var(--font-inter)',
                },
              }}
            />
          </RoomProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
