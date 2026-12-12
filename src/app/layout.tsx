import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { IBM_Plex_Sans_Arabic, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import { StudyStoreProvider } from '@/context/StudyStoreContext';
import {
  APP_FULL_NAME,
  APP_ICON_DATA_URI,
  APP_NAME,
  APP_TAGLINE,
  STORAGE_KEYS,
  THEMES,
} from '@/lib/constants';

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-plex-arabic',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jetbrains',
});

export const metadata: Metadata = {
  title: { default: APP_FULL_NAME, template: `%s | ${APP_NAME}` },
  description: APP_TAGLINE,
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: 'default' },
  formatDetection: { telephone: false, email: false, address: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover', // يفعّل env(safe-area-inset-*)
  themeColor: THEMES[0].themeColor,
};

/**
 * يعمل قبل أول رسم: يقرأ السمة المحفوظة ويضبط data-theme على <html>
 * فلا يحدث وميض (flash) بين السمة الافتراضية والسمة المختارة.
 */
const THEME_COLORS = Object.fromEntries(THEMES.map((t) => [t.id, t.themeColor]));

const THEME_BOOT_SCRIPT = `(function(){try{
var k=${JSON.stringify(STORAGE_KEYS.settings)};
var colors=${JSON.stringify(THEME_COLORS)};
var ok=function(v){return v==='light'||v==='sepia'||v==='dark'};
var t='light';
var raw=window.localStorage.getItem(k);
if(raw){var p=JSON.parse(raw);if(p&&ok(p.theme)){t=p.theme;}}
else if(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches){t='dark';}
document.documentElement.setAttribute('data-theme',t);
var m=document.querySelector('meta[name="theme-color"]');
if(m){m.setAttribute('content',colors[t]);}
}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      className={`${plexArabic.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        {/* أيقونات SVG مضمّنة: لا ملفات خارجية ولا أخطاء 404 */}
        <link rel="icon" type="image/svg+xml" href={APP_ICON_DATA_URI} />
        <link rel="apple-touch-icon" href={APP_ICON_DATA_URI} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        <noscript>
          <p style={{ padding: '1rem', textAlign: 'center' }}>
            يحتاج تطبيق «معرفتي» إلى تفعيل JavaScript ليعمل.
          </p>
        </noscript>
        <StudyStoreProvider>{children}</StudyStoreProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
