import { useState } from 'react'
import Head from 'next/head'
import Layout from '../components/Layout'
import { loadData, saveData, verifyPassword, hashPassword } from '../lib/store'
import { Check } from 'lucide-react'

export default function SettingsPage() {
  const [curPw,  setCurPw]  = useState('')
  const [newPw,  setNewPw]  = useState('')
  const [newPw2, setNewPw2] = useState('')
  const [msg,    setMsg]    = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleChange(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    if (!curPw || !newPw || !newPw2) { setMsg({ type: 'err', text: '모든 항목을 입력해주세요.' }); return }
    if (newPw.length < 8) { setMsg({ type: 'err', text: '새 비밀번호는 8자 이상이어야 합니다.' }); return }
    if (newPw !== newPw2) { setMsg({ type: 'err', text: '새 비밀번호가 일치하지 않습니다.' }); return }
    setSaving(true)
    try {
      const d = loadData()
      const ok = await verifyPassword(curPw, d.auth.passwordHash)
      if (!ok) { setMsg({ type: 'err', text: '현재 비밀번호가 올바르지 않습니다.' }); return }
      d.auth.passwordHash = await hashPassword(newPw)
      saveData(d)
      setMsg({ type: 'ok', text: '비밀번호가 변경되었습니다.' })
      setCurPw(''); setNewPw(''); setNewPw2('')
    } finally { setSaving(false) }
  }

  return (
    <>
      <Head><title>NetIPM · 설정</title></Head>
      <Layout>
        <h1 className="text-xl font-semibold text-ap-g800 tracking-tight mb-6">설정</h1>
        <div className="max-w-md">
          <div className="card p-6">
            <h2 className="text-[15px] font-semibold text-ap-g700 mb-4">비밀번호 변경</h2>
            <form onSubmit={handleChange} className="space-y-4">
              <div>
                <label className="lbl">현재 비밀번호</label>
                <input className="input-field" type="password" value={curPw}
                  onChange={e => setCurPw(e.target.value)} autoComplete="current-password" />
              </div>
              <div>
                <label className="lbl">새 비밀번호</label>
                <input className="input-field" type="password" value={newPw}
                  onChange={e => setNewPw(e.target.value)} autoComplete="new-password"
                  placeholder="8자 이상" />
              </div>
              <div>
                <label className="lbl">새 비밀번호 확인</label>
                <input className="input-field" type="password" value={newPw2}
                  onChange={e => setNewPw2(e.target.value)} autoComplete="new-password" />
              </div>
              {msg && (
                <div className={`flex items-center gap-2 text-sm rounded-lg px-3.5 py-2.5 border
                  ${msg.type === 'ok'
                    ? 'text-green-700 bg-green-50 border-green-200'
                    : 'text-red-500 bg-red-50 border-red-100'}`}>
                  {msg.type === 'ok' && <Check size={14} />}
                  {msg.text}
                </div>
              )}
              <button type="submit" className="btn-primary w-full" disabled={saving}>
                {saving ? '변경 중...' : '비밀번호 변경'}
              </button>
            </form>
          </div>

          <div className="card p-6 mt-4">
            <h2 className="text-[15px] font-semibold text-ap-g700 mb-2">데이터 초기화</h2>
            <p className="text-sm text-ap-g500 mb-4">모든 서브넷 및 IP 데이터를 삭제합니다. 비밀번호는 유지됩니다.</p>
            <button className="btn-danger border border-red-200 hover:bg-red-50 w-full py-2 text-sm"
              onClick={() => {
                if (!confirm('모든 IP 데이터를 초기화합니다. 계속하시겠습니까?')) return
                const d = loadData(); d.subnets = []; d.ipData = {}; saveData(d)
                alert('초기화 완료.')
              }}>
              데이터 초기화
            </button>
          </div>
        </div>
      </Layout>
    </>
  )
}
