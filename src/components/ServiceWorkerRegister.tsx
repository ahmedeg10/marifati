'use client';

import { useEffect } from 'react';

/**
 * يسجّل public/sw.js في الإنتاج فقط.
 * في التطوير يلغي أي Service Worker وكاش قديم كي لا تظهر نسخ قديمة أثناء العمل.
 * بعد اكتمال التحميل يرسل للـ SW قائمة ملفات /_next/static الحالية لتعمل الصفحة دون إنترنت.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => registrations.forEach((r) => void r.unregister()))
        .catch(() => undefined);
      if ('caches' in window) {
        caches
          .keys()
          .then((keys) => keys.filter((k) => k.startsWith('marifati-')).forEach((k) => void caches.delete(k)))
          .catch(() => undefined);
      }
      return;
    }

    let cancelled = false;

    const register = async () => {
      try {
        await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
        const ready = await navigator.serviceWorker.ready;
        if (cancelled) return;
        const urls = performance
          .getEntriesByType('resource')
          .map((entry) => entry.name)
          .filter((name) => name.includes('/_next/static/'));
        ready.active?.postMessage({ type: 'CACHE_URLS', urls });
      } catch {
        /* التسجيل اختياري: التطبيق يعمل بدونه */
      }
    };

    if (document.readyState === 'complete') {
      void register();
    } else {
      window.addEventListener('load', register, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('load', register);
    };
  }, []);

  return null;
}
