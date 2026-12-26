import { redirect } from 'next/navigation'
import { Brand } from '@/components/brand'
import { currentAdmin } from '@/lib/server/supabase'
import { LoginForm } from '../forms'

export default async function Login() {
  if (await currentAdmin()) redirect('/admin')
  return (
    <main className="login">
      <Brand />
      <h1>دخول الإدارة</h1>
      <LoginForm />
    </main>
  )
}
