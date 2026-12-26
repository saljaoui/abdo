import Link from 'next/link'
import { after } from 'next/server'
import { Download, Search } from 'lucide-react'
import { money } from '@/lib/store'
import { formatDate, localPhone, statuses } from '@/lib/orders'
import { deliverNotifications } from '@/lib/server/notifications'
import { readFilters, type SearchParams } from '@/lib/server/filters'
import { requireAdmin } from '@/lib/server/supabase'
import { AdminHeader } from './header'

const pageSize = 25

export default async function Dashboard({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { db, email } = await requireAdmin()
  const { values, args, page } = readFilters(await searchParams)
  const [stats, cities, found, unsent] = await Promise.all([
    db.rpc('order_stats').single(),
    db.rpc('order_cities'),
    db.rpc('search_orders', { ...args, p_limit: pageSize, p_offset: (page - 1) * pageSize }),
    db
      .from('order_notifications')
      .select('id', { count: 'exact', head: true })
      .or('status.eq.failed,attempts.gte.3')
      .neq('status', 'sent'),
  ])
  const failure = stats.error ?? cities.error ?? found.error ?? unsent.error
  if (failure) throw new Error('dashboard ' + failure.code)
  // Also a safety net: opening the dashboard sends anything still waiting.
  after(() => deliverNotifications())

  const orders = found.data!
  const total = orders[0]?.matches ?? 0
  const pages = Math.max(Math.ceil(total / pageSize), 1)
  const query = (extra: Record<string, string> = {}) => {
    const entries = Object.entries({ ...values, ...extra }).filter(([, v]) => v) as string[][]
    return entries.length ? '?' + new URLSearchParams(entries) : ''
  }
  const filtered = Object.values(values).some(Boolean)
  const s = stats.data!
  const cards = [
    ['كل الطلبات', s.total, ''],
    ['جديدة', s.new, 'new'],
    ['مؤكدة', s.confirmed, 'confirmed'],
    ['قيد الشحن', s.shipped, 'shipped'],
    ['تم تسليمها', s.delivered, 'delivered'],
    ['ملغاة', s.cancelled, 'cancelled'],
  ] as const

  return (
    <>
      <AdminHeader email={email} />
      <main className="admin-wrap">
        <h1>الطلبات</h1>
        {!!unsent.count && (
          <p className="warning" role="status">
            لم تصل إشعارات {unsent.count} من الطلبات. الطلبات محفوظة هنا. تحقّق من إعدادات الإشعارات.
          </p>
        )}
        <ul className="stats">
          {cards.map(([label, count, status]) => (
            <li key={label}>
              <Link href={'/admin' + (status && '?status=' + status)}>
                <span>{label}</span>
                <strong>{count}</strong>
              </Link>
            </li>
          ))}
          <li className="revenue">
            <span>مداخيل الطلبات المسلّمة (مع التوصيل)</span>
            <strong>{money(s.revenue_centimes)}</strong>
          </li>
        </ul>

        <form className="filters" action="/admin" role="search" key={query()}>
          <label className="wide">
            بحث
            <input
              name="q"
              type="search"
              defaultValue={values.q}
              placeholder="الاسم أو الهاتف أو رقم الطلب"
            />
          </label>
          <label>
            الحالة
            <select name="status" defaultValue={values.status ?? ''}>
              <option value="">الكل</option>
              {Object.entries(statuses).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            المدينة
            <select name="city" defaultValue={values.city ?? ''}>
              <option value="">الكل</option>
              {cities.data!.map((city) => (
                <option key={city}>{city}</option>
              ))}
            </select>
          </label>
          <label>
            من تاريخ
            <input type="date" name="from" defaultValue={values.from} />
          </label>
          <label>
            إلى تاريخ
            <input type="date" name="to" defaultValue={values.to} />
          </label>
          <div className="filter-actions">
            <button className="button small">
              <Search size={17} /> عرض
            </button>
            {filtered && <Link href="/admin">مسح</Link>}
            <a href={'/admin/export' + query()} download>
              <Download size={17} /> تصدير CSV
            </a>
          </div>
        </form>

        <p className="count">{total} نتيجة</p>
        {orders.length === 0 ? (
          <p className="none">
            {filtered ? 'لا توجد طلبات مطابقة.' : 'لا توجد طلبات بعد. ستظهر هنا فور تسجيلها.'}
          </p>
        ) : (
          <ul className="orders">
            {orders.map((order) => (
              <li key={order.id}>
                <Link href={'/admin/orders/' + order.id}>
                  <span className={'badge ' + order.status}>{statuses[order.status]}</span>
                  <strong>{order.customer_name}</strong>
                  <span>{order.city}</span>
                  <bdi dir="ltr">{localPhone(order.phone)}</bdi>
                  <span>
                    {money(order.total_centimes)} <small>× {order.quantity}</small>
                  </span>
                  <small>
                    <bdi dir="ltr">{order.reference}</bdi> · {formatDate(order.created_at)}
                  </small>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <nav className="pages" aria-label="الصفحات">
            {page > 1 && <Link href={'/admin' + query({ page: String(page - 1) })}>السابق</Link>}
            <span>
              {page} / {pages}
            </span>
            {page < pages && (
              <Link href={'/admin' + query({ page: String(page + 1) })}>التالي</Link>
            )}
          </nav>
        )}
      </main>
    </>
  )
}
