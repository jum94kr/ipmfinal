import { useState } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import { loadData, verifyPassword, setSession } from '../lib/store'

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!username.trim() || !password) return
    setLoading(true); setError('')
    try {
      const data = loadData()
      if (username.trim() !== data.auth.username) {
        setError('아이디 또는 비밀번호가 올바르지 않습니다.')
        return
      }
      const ok = await verifyPassword(password, data.auth.passwordHash)
      if (!ok) { setError('아이디 또는 비밀번호가 올바르지 않습니다.'); return }
      setSession(username.trim())
      router.push('/dashboard')
    } finally { setLoading(false) }
  }

  return (
    <>
      <Head><title>NetIPM</title></Head>
      <div className="min-h-screen bg-ap-g50 flex items-center justify-center p-4">
        <div className="w-full max-w-[360px]">
          {/* Logo */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-ap-blue rounded-2xl mb-5 shadow-sm">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="9" height="9" rx="2"/><rect x="13" y="2" width="9" height="9" rx="2"/>
                <rect x="2" y="13" width="9" height="9" rx="2"/><rect x="13" y="13" width="9" height="9" rx="2"/>
              </svg>
            </div>
            <h1 className="text-2xl font-semibold text-ap-g800 tracking-tight">NetIPM</h1>
            <p className="text-sm text-ap-g400 mt-1">IP Address Management</p>
          </div>

          {/* Card */}
          <div className="card p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="lbl">Username</label>
                <input className="input-field" type="text" value={username}
                  onChange={e => setUsername(e.target.value)}
                  autoFocus autoComplete="username" placeholder="Username" />
              </div>
              <div>
                <label className="lbl">Password</label>
                <input className="input-field" type="password" value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password" placeholder="••••••••••" />
              </div>
              {error && (
                <div className="flex items-center gap-2 text-red-500 bg-red-50 border border-red-100 rounded-lg px-3.5 py-2.5 text-sm">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                  {error}
                </div>
              )}
              <button type="submit" className="btn-primary w-full justify-center mt-2"
                disabled={loading || !username || !password}>
                {loading
                  ? <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                      </svg>로그인 중...
                    </span>
                  : '로그인'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  )
}
