import type { MetadataRoute } from 'next';
import {
  APP_FULL_NAME,
  APP_ICON_DATA_URI,
  APP_ICON_MASKABLE_DATA_URI,
  APP_NAME,
  APP_TAGLINE,
  THEMES,
} from '@/lib/constants';

/**
 * Web App Manifest الأصلي في Next.js App Router (يُخدَّم على /manifest.webmanifest).
 * الأيقونات SVG مضمّنة كـ data-URI، فلا توجد ملفات صور خارجية ولا أخطاء 404.
 */
export default function manifest(): MetadataRoute.Manifest {
  const themeColor = THEMES[0].themeColor;
  return {
    id: '/',
    name: APP_FULL_NAME,
    short_name: APP_NAME,
    description: APP_TAGLINE,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    dir: 'rtl',
    lang: 'ar',
    background_color: themeColor,
    theme_color: themeColor,
    categories: ['education', 'productivity'],
    icons: [
      { src: APP_ICON_DATA_URI, sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
      { src: APP_ICON_DATA_URI, sizes: '512x512', type: 'image/svg+xml', purpose: 'any' },
      { src: APP_ICON_MASKABLE_DATA_URI, sizes: '512x512', type: 'image/svg+xml', purpose: 'maskable' },
    ],
  };
}
