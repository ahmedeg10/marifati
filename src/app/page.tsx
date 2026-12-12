'use client';

import AppShell from '@/components/AppShell';
import AppSkeleton from '@/components/AppSkeleton';
import { useStudyStore } from '@/context/StudyStoreContext';

/**
 * البيانات تأتي من localStorage (غير متاحة على الخادم)، لذا يُعرض هيكل التحميل
 * حتى يكتمل الـ mount (isMounted) ثم التطبيق الفعلي — فلا يحدث Hydration mismatch.
 */
export default function HomePage() {
  const { isMounted } = useStudyStore();
  return isMounted ? <AppShell /> : <AppSkeleton />;
}
