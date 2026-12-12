# معرفتي — مساحة الدراسة والمعرفة (PWA)

مساحة هادئة لتنظيم الدراسة: أقسام ومذكرات بعمق غير محدود، محرر Markdown، بحث فوري، نسخ احتياطي JSON، وثلاث سمات للقراءة.
**Next.js 15 (App Router) · TypeScript · Tailwind CSS 3 · Lucide · react-markdown**

## التشغيل

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # فحص TypeScript
npm run build && npm start
```

> الخطوط (IBM Plex Sans Arabic و JetBrains Mono) تُحمَّل وقت البناء عبر `next/font/google`، فيحتاج أول `build` إلى اتصال بالإنترنت.

## النشر على Vercel
ارفع المجلد كما هو (Framework Preset: Next.js). لا متغيّرات بيئة ولا خادم: كل البيانات تُحفظ في `localStorage` على جهاز المستخدم.

## تثبيته كتطبيق
- **Android / Chrome / Edge:** قائمة المتصفح ← «تثبيت التطبيق».
- **iPhone (Safari):** مشاركة ← «إضافة إلى الشاشة الرئيسية».
- الـ Service Worker يُسجَّل في وضع الإنتاج فقط (`npm start` أو Vercel) ويتيح فتح التطبيق دون إنترنت بعد الزيارة الأولى.

## ملاحظات مهمة
- البيانات داخل المتصفح فقط → استخدم زر **النسخ الاحتياطي** دوريًا، ولنقلها بين الأجهزة استورد الملف بوضع «دمج» (الأحدث تعديلًا يفوز).
- اختصارات: `Ctrl/⌘ + K` بحث عام · `Ctrl/⌘ + B` عريض (في المحرر) · `Esc` خروج من وضع التركيز.
- التوجيه عبر `location.hash` (`#/f/<id>` قسم، `#/n/<id>` مذكرة) فيعمل زر الرجوع في الجوال.

## البنية
```
src/
  app/            layout.tsx · page.tsx · manifest.ts · globals.css
  components/     واجهة المستخدم (AppShell, Sidebar, FolderView, NoteReaderEditor, ...)
  context/        StudyStoreContext.tsx  (الحالة، الحفظ المؤجّل، التنقل، النسخ الاحتياطي)
  lib/            tree · storage · search · markdown · text · constants · clipboard
  data/           starterData.ts (المحتوى التجريبي)
  hooks/ types/
public/sw.js      Service Worker
```
