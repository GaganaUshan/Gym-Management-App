import type { Metadata, Viewport } from 'next';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { PwaRegister } from '@/components/pwa/PwaRegister';
import { AppSplash } from '@/components/ui/LoadingScreen';
import '@/styles/tokens.css';
import '@/styles/animations.css';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'BODYFLOW — Understand Your Body. Build Your Balance.',
  description:
    'BODYFLOW is a personal body and wellness management platform developed by CENTRAQUBE. Understand your body, define realistic goals, and build sustainable consistency.',
  applicationName: 'BODYFLOW',
  manifest: '/manifest.webmanifest?v=4',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'BODYFLOW',
  },
  icons: {
    icon: [
      { url: '/favicon.ico?v=3', sizes: '32x32' },
      { url: '/icons/favicon-32.png?v=3', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png?v=3', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png?v=3', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico?v=3',
    apple: [{ url: '/icons/apple-touch-icon.png?v=3', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#3E403E',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
        />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <AppSplash />
            <PwaRegister />
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
