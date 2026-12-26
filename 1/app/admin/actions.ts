'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { isStatus } from '@/lib/orders'
import { deliverNotifications } from '@/lib/server/notifications'
import { allowed, clientIp } from '@/lib/server/protection'
import { requireAdmin, sessionClient } from '@/lib/server/supabase'

export type FormState = { error?: string; saved?: boolean }

export async function signIn(_: FormState, data: FormData): Promise<FormState> {
  const input = z
    .object({ email: z.email().max(200), password: z.string().min(1).max(200) })
    .safeParse({ email: data.get('email'), password: data.get('password') })
  // One message for every failure, so it never reveals which accounts exist.
  const wrong = { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' }
  if (!input.success) return wrong
  try {
    const ip = await clientIp()
    const email = input.data.email.toLowerCase()
    if (!(await allowed('login', ip, 20, 900)) || !(await allowed('login', ip + email, 6, 900)))
      return { error: 'محاولات كثيرة. انتظر 15 دقيقة ثم حاول من جديد.' }
    const db = await sessionClient()
    const { data: session, error } = await db.auth.signInWithPassword(input.data)
    if (error) return wrong
    const { data: admin } = await db
      .from('admin_users')
      .select('user_id')
      .eq('user_id', session.user.id)
      .maybeSingle()
    if (!admin) {
      await db.auth.signOut({ scope: 'local' })
      return wrong
    }
  } catch (e) {
    console.error('sign in failed:', e instanceof Error ? e.message : 'unknown')
    return { error: 'تعذّر تسجيل الدخول حالياً. حاول بعد قليل.' }
  }
  redirect('/admin')
}

export async function signOut() {
  const db = await sessionClient()
  await db.auth.signOut({ scope: 'local' })
  redirect('/admin/login')
}

export async function updateStatus(_: FormState, data: FormData): Promise<FormState> {
  const { db } = await requireAdmin()
  const id = z.uuid().safeParse(data.get('id'))
  const status = data.get('status')
  if (!id.success || !isStatus(status)) return { error: 'حالة غير صالحة.' }
  const { data: rows, error } = await db
    .from('orders')
    .update({ status })
    .eq('id', id.data)
    .select('id')
  if (error || !rows.length) {
    console.error('status update failed:', error?.code ?? 'no row')
    return { error: 'تعذّر حفظ الحالة. حاول من جديد.' }
  }
  revalidatePath('/admin', 'layout')
  return { saved: true }
}

export async function resendNotifications(data: FormData) {
  const { db } = await requireAdmin()
  const id = z.uuid().safeParse(data.get('id'))
  if (!id.success) return
  const { error } = await db.rpc('retry_notifications', { p_order: id.data })
  if (error) console.error('notification retry failed:', error.code)
  else await deliverNotifications()
  revalidatePath('/admin/orders/' + id.data)
}
