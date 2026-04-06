import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

/**
 * Rahi - AI-Enabled Telemedicine System
 * 
 * This is the root layout for the entire application.
 * It includes PWA configuration, meta tags, and global providers.
 */

export const metadata: Metadata = {
  title: 'Rahi - AI-Powered Telemedicine',
  description: 'AI-enabled offline-supported symptom assessment and teleconsultation system for rural healthcare',
  keywords: ['telemedicine', 'healthcare', 'AI', 'symptom assessment', 'rural health', 'teleconsultation'],
  authors: [{ name: 'Rahi Team' }],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Rahi',
  },
  formatDetection: {
    telephone: true,
  },
  openGraph: {
    type: 'website',
    siteName: 'Rahi',
    title: 'Rahi - AI-Powered Telemedicine',
    description: 'AI-enabled offline-supported symptom assessment and teleconsultation system for rural healthcare',
  },
};

export const viewport: Viewport = {
  themeColor: '#06b6d4',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

import OfflineManager from '@/components/OfflineManager';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        {/* PWA Icons */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon-512.png" type="image/png" />
        <link rel="apple-touch-icon" href="/icon-512.png" />
        
        {/* Service Worker Registration */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js')
                    .then(function(registration) {
                      console.log('ServiceWorker registration successful');
                    })
                    .catch(function(err) {
                      console.log('ServiceWorker registration failed: ', err);
                    });
                });
              }
            `,
          }}
        />
      </head>
      <body className={inter.className} suppressHydrationWarning>
        {/* Offline Indicator will be injected by client component */}
        <OfflineManager />
        <main className="min-h-screen">
          {children}
        </main>
      </body>
    </html>
  );
}
