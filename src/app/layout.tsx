import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { getSiteSettings } from '@/server/services';
import './globals.css';

/**
 * Root layout — owns <html>, self-hosted fonts (committed in ./fonts, so the
 * build needs no network), the global token stylesheet, and the pre-hydration theme
 * script that sets `.dark` before first paint to avoid FOUC (tokens §7).
 */

// Each file is a variable font (Google's latin subset). The weights are listed one
// by one, not as a range, so an unlisted weight still snaps to the nearest of them.
const display = localFont({
  src: [
    { path: './fonts/space-grotesk-latin.woff2', weight: '500', style: 'normal' },
    { path: './fonts/space-grotesk-latin.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-display',
  display: 'swap',
});

const body = localFont({
  src: [
    { path: './fonts/inter-latin.woff2', weight: '400', style: 'normal' },
    { path: './fonts/inter-latin.woff2', weight: '500', style: 'normal' },
    { path: './fonts/inter-latin.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-body',
  display: 'swap',
});

const mono = localFont({
  src: [
    { path: './fonts/jetbrains-mono-latin.woff2', weight: '400', style: 'normal' },
    { path: './fonts/jetbrains-mono-latin.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-mono',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const { siteName, siteDescription, defaultOgImage } = await getSiteSettings();
  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
    ),
    title: {
      default: `${siteName} — Engineering portfolio`,
      template: `%s · ${siteName}`,
    },
    description: siteDescription,
    applicationName: siteName,
    authors: [{ name: siteName }],
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      siteName,
      url: '/',
      title: `${siteName} — Engineering portfolio`,
      description: siteDescription,
      // og:image supplied from site settings when configured (1200×630 asset).
      // When defaultOgImage is empty it is omitted, as before.
      ...(defaultOgImage ? { images: [defaultOgImage] } : {}),
    },
    twitter: { card: 'summary_large_image' },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBFAF7' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0D12' },
  ],
};

/* Runs before paint: apply persisted/system theme + sync <meta theme-color>. */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;var r=document.documentElement;r.classList.toggle('dark',d);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',d?'#0B0D12':'#FBFAF7');}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${body.variable} ${mono.variable}`}
    >
      <head>
        <meta name="theme-color" content="#FBFAF7" />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
