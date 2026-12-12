/**
 * هيكل التحميل: يُعرض قبل اكتمال الـ mount لتفادي أخطاء الـ Hydration
 * (لأن البيانات تأتي من localStorage ولا وجود لها على الخادم). ثابت تمامًا فلا اختلاف بين الخادم والعميل.
 */
export default function AppSkeleton() {
  return (
    <div className="flex h-dvh w-full overflow-hidden bg-canvas" aria-busy="true" aria-label="جارٍ تحميل مساحتك">
      <aside className="hidden w-72 shrink-0 flex-col gap-3 border-e border-line bg-card p-4 md:flex lg:w-80">
        <div className="flex items-center gap-3">
          <div className="skeleton h-9 w-9" />
          <div className="skeleton h-5 w-28" />
        </div>
        <div className="skeleton mt-2 h-11 w-full" />
        <div className="mt-3 space-y-2">
          {[78, 64, 70, 58, 66].map((w, i) => (
            <div key={i} className="skeleton h-9" style={{ width: `${w}%` }} />
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center gap-3 border-b border-line px-4">
          <div className="skeleton h-9 w-9 md:hidden" />
          <div className="skeleton h-5 w-40" />
          <div className="flex-1" />
          <div className="skeleton h-9 w-9" />
          <div className="skeleton h-9 w-9" />
        </div>
        <div className="mx-auto w-full max-w-content space-y-6 px-4 pt-8 sm:px-8 sm:pt-10">
          <div className="flex items-center gap-4">
            <div className="skeleton h-16 w-16 shrink-0 !rounded-3xl" />
            <div className="w-full max-w-md space-y-2.5">
              <div className="skeleton h-7 w-2/3" />
              <div className="skeleton h-4 w-full" />
            </div>
          </div>
          <div className="skeleton h-11 w-full" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-44 !rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
