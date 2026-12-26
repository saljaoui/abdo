import Link from 'next/link'
import { LogOut } from 'lucide-react'
import { Brand } from '@/components/brand'
import { signOut } from './actions'

export function AdminHeader({ email }: { email: string }) {
  return (
    <header>
      <div className="admin-wrap">
        <Brand />
        <Link href="/admin">الطلبات</Link>
        <form action={signOut}>
          <bdi className="account">{email}</bdi>
          <button>
            <LogOut size={18} /> خروج
          </button>
        </form>
      </div>
    </header>
  )
}
