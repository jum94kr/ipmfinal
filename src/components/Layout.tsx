import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { getSession, clearSession } from '../lib/store'
import { LayoutGrid, Code2, LogOut, Network, Settings } from 'lucide-react'

interface Props { children: React.ReactNode }

export default function Layout({ children }: Props) {
  const router = useRouter()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!getSession()) { router.push('/'); return }
    setReady(true)
  }, [router])

  if (!ready) return null

  const nav = [
    { href: '/dashboard', label: 'IP 대시보드',   icon: LayoutGrid },
    { href: '/config',    label: '설정 자동생성',  icon: Code2 },
    { href: '/settings',  label: '설정',           icon: Settings },
  ]

  function logout() { clearSession(); router.push('/') }

  return (
    <div className="min-h-screen bg-ap-g50 flex flex-col">
      <header className="bg-white/80 backdrop-blur-xl border-b border-ap-g100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center gap-4">
          <Link href="/dashboard" className="flex items-center gap-2 no-underline">
            <div className="w-7 h-7 bg-ap-blue rounded-lg flex items-center justify-center">
              <Network size={14} color="white" strokeWidth={2} />
            </div>
            <span className="font-semibold text-ap-g800 text-[15px] tracking-tight">NetIPM</span>
          </Link>

          <nav className="flex items-center gap-0.5 ml-3">
            {nav.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all no-underline
                  ${router.pathname === href
                    ? 'bg-ap-g100 text-ap-g800 font-medium'
                    : 'text-ap-g500 hover:text-ap-g700 hover:bg-ap-g50'}`}>
                <Icon size={13} />{label}
              </Link>
            ))}
          </nav>

          <button onClick={logout}
            className="ml-auto flex items-center gap-1.5 text-ap-g400 hover:text-ap-g700 text-sm transition-colors">
            <LogOut size={14} />로그아웃
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
        {children}
      </main>
    </div>
  )
}
