'use client'

import { useActionState } from 'react'
import { statuses, type OrderStatus } from '@/lib/orders'
import { signIn, updateStatus } from './actions'

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, {})
  return (
    <form action={action}>
      <label>
        البريد الإلكتروني
        <input name="email" type="email" autoComplete="username" required dir="ltr" />
      </label>
      <label>
        كلمة المرور
        <input name="password" type="password" autoComplete="current-password" required dir="ltr" />
      </label>
      {state.error && <p role="alert">{state.error}</p>}
      <button className="button" disabled={pending}>
        {pending ? 'جارٍ الدخول…' : 'دخول'}
      </button>
    </form>
  )
}

export function StatusForm({ id, status }: { id: string; status: OrderStatus }) {
  const [state, action, pending] = useActionState(updateStatus, {})
  return (
    <form action={action} className="status-form">
      <input type="hidden" name="id" value={id} />
      <label>
        حالة الطلب
        {/* The key resets the menu to the saved value after each update. */}
        <select name="status" defaultValue={status} key={status}>
          {Object.entries(statuses).map(([value, label]) => (
            <option value={value} key={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <button className="button small" disabled={pending}>
        {pending ? 'جارٍ الحفظ…' : 'حفظ الحالة'}
      </button>
      <p role="status">{pending ? '' : (state.error ?? (state.saved ? 'تم الحفظ.' : ''))}</p>
    </form>
  )
}
