'use client'
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="wrap section confirmation">
      <h1>حدث خطأ غير متوقع</h1>
      <p>لم نتمكن من عرض الصفحة. حاول من جديد بعد لحظات.</p>
      <button className="button" onClick={() => retry()}>
        إعادة المحاولة
      </button>
    </main>
  )
}
