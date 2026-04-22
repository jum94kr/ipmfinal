import { useEffect, useState, useCallback } from 'react'
import Head from 'next/head'
import Layout from '../components/Layout'
import SubnetAccordion from '../components/SubnetAccordion'
import { Plus, RefreshCw, List, LayoutGrid, X } from 'lucide-react'
import {
  loadData, saveData, initSubnetIps, validateCidr,
  IpEntry, IpStatus, Subnet, parseSubnetHosts,
} from '../lib/store'

type Tab = 'grid' | 'used'

export default function DashboardPage() {
  const [subnets, setSubnets]   = useState<Subnet[]>([])
  const [ipData, setIpData]     = useState<Record<string, IpEntry>>({})
  const [tab, setTab]           = useState<Tab>('grid')
  const [addOpen, setAddOpen]   = useState(false)
  const [newCidr, setNewCidr]   = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [addErr, setAddErr]     = useState('')

  function loadAll() {
    const d = loadData()
    setSubnets(d.subnets)
    setIpData(d.ipData)
  }

  useEffect(() => { loadAll() }, [])

  const handleUpdate = useCallback((ip: string, status: IpStatus, desc: string) => {
    setIpData(prev => {
      const next = { ...prev, [ip]: { status, desc, updatedAt: new Date().toISOString() } }
      const d = loadData(); d.ipData = next; saveData(d)
      return next
    })
  }, [])

  function handleDelete(cidr: string) {
    if (!confirm(`"${cidr}" 대역을 삭제합니까?`)) return
    const d = loadData()
    d.subnets = d.subnets.filter(s => s.cidr !== cidr)
    saveData(d)
    loadAll()
  }

  function handleAdd() {
    const cidr = newCidr.trim()
    if (!cidr) return
    if (!validateCidr(cidr)) { setAddErr('올바른 CIDR 형식이 아닙니다. 예) 10.0.0.0/24'); return }
    const d = loadData()
    if (d.subnets.find(s => s.cidr === cidr)) { setAddErr('이미 등록된 서브넷입니다.'); return }
    d.subnets.push({ cidr, label: newLabel.trim() })
    d.ipData = initSubnetIps(cidr, d.ipData)
    saveData(d)
    setNewCidr(''); setNewLabel(''); setAddErr(''); setAddOpen(false)
    loadAll()
  }

  // Stats
  const allHosts  = Object.keys(ipData)
  const totalUsed = allHosts.filter(ip => ipData[ip]?.status === 'used').length
  const totalFree = allHosts.filter(ip => ipData[ip]?.status === 'free').length
  const usedList  = allHosts
    .filter(ip => ipData[ip]?.status === 'used')
    .sort((a, b) => {
      const n = (ip: string) => ip.split('.').reduce((acc, o) => acc * 256 + parseInt(o), 0)
      return n(a) - n(b)
    })

  return (
    <>
      <Head><title>NetIPM · 대시보드</title></Head>
      <Layout>
        {/* Top bar */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold text-ap-g800 tracking-tight">IP 대역 관리</h1>
            <p className="text-sm text-ap-g400 mt-0.5">
              {subnets.length}개 서브넷 · 사용중 {totalUsed}개 · 가용 {totalFree}개
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={loadAll} className="btn-ghost flex items-center gap-1.5">
              <RefreshCw size={13} /> 새로고침
            </button>
            <button onClick={() => setAddOpen(true)} className="btn-primary flex items-center gap-1.5">
              <Plus size={14} /> 대역 추가
            </button>
          </div>
        </div>

        {/* Summary cards */}
        {subnets.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              { label: '전체 IP', val: allHosts.length, color: 'text-ap-g700' },
              { label: '사용중',  val: totalUsed,       color: 'text-green-600' },
              { label: '사용 가능', val: totalFree,     color: 'text-ap-blue' },
            ].map(s => (
              <div key={s.label} className="card p-4">
                <div className="text-[11px] font-semibold text-ap-g400 uppercase tracking-widest mb-1">{s.label}</div>
                <div className={`text-2xl font-semibold font-mono ${s.color}`}>{s.val}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-4 bg-ap-g100 p-1 rounded-lg w-fit">
          {([
            { key: 'grid', label: 'IP 그리드',   icon: LayoutGrid },
            { key: 'used', label: `사용 목록${totalUsed > 0 ? ` (${totalUsed})` : ''}`, icon: List },
          ] as const).map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-sm font-medium transition-all
                ${tab === key ? 'bg-white shadow-sm text-ap-g800' : 'text-ap-g500 hover:text-ap-g700'}`}>
              <Icon size={13} />{label}
            </button>
          ))}
        </div>

        {/* Grid tab */}
        {tab === 'grid' && (
          <div className="space-y-3">
            {subnets.length === 0 ? (
              <div className="card p-14 text-center">
                <div className="text-ap-g200 mb-3 flex justify-center">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
                    <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
                    <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
                  </svg>
                </div>
                <p className="text-ap-g500 font-medium mb-1">등록된 서브넷이 없습니다</p>
                <p className="text-ap-g400 text-sm">오른쪽 상단 "대역 추가" 버튼으로 시작하세요.</p>
              </div>
            ) : (
              subnets.map(s => (
                <SubnetAccordion key={s.cidr} cidr={s.cidr} label={s.label}
                  ipData={ipData} onUpdate={handleUpdate} onDelete={handleDelete} />
              ))
            )}
          </div>
        )}

        {/* Used list tab */}
        {tab === 'used' && (
          <div className="card overflow-hidden">
            {usedList.length === 0 ? (
              <div className="p-12 text-center text-ap-g400">사용중인 IP가 없습니다.</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-ap-g100">
                    {['IP 주소', '서브넷', '설명', '작업'].map((h, i) => (
                      <th key={h} className={`px-5 py-3 text-[11px] font-semibold text-ap-g400 uppercase tracking-widest ${i === 3 ? 'text-right' : 'text-left'}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {usedList.map((ip, i) => {
                    const sub = subnets.find(s => parseSubnetHosts(s.cidr).includes(ip))
                    return (
                      <tr key={ip}
                        className={`hover:bg-ap-g50 transition-colors ${i < usedList.length - 1 ? 'border-b border-ap-g50' : ''}`}>
                        <td className="px-5 py-3">
                          <span className="font-mono text-sm text-ap-g800">{ip}</span>
                        </td>
                        <td className="px-5 py-3">
                          {sub ? <span className="tag-gray font-mono text-[11px]">{sub.cidr}</span> : '—'}
                        </td>
                        <td className="px-5 py-3 text-sm text-ap-g500">{ipData[ip]?.desc || '—'}</td>
                        <td className="px-5 py-3 text-right">
                          <button
                            className="inline-flex items-center gap-1.5 text-xs text-red-500 hover:text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors"
                            onClick={() => handleUpdate(ip, 'free', '')}
                          >
                            <X size={12} /> 해제
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Add subnet modal */}
        {addOpen && (
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setAddOpen(false); setAddErr('') }}>
            <div className="bg-white rounded-apple-lg shadow-lg w-full max-w-md p-6"
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-[15px] font-semibold text-ap-g800">네트워크 대역 추가</h2>
                <button onClick={() => { setAddOpen(false); setAddErr('') }} className="btn-ghost p-1.5">
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="lbl">CIDR 표기</label>
                  <input className="input-field font-mono" value={newCidr}
                    onChange={e => { setNewCidr(e.target.value); setAddErr('') }}
                    placeholder="예) 10.200.86.0/24" autoFocus
                    onKeyDown={e => e.key === 'Enter' && handleAdd()} />
                  <p className="text-xs text-ap-g400 mt-1.5">최소 /16 ~ 최대 /32</p>
                </div>
                <div>
                  <label className="lbl">라벨 (선택)</label>
                  <input className="input-field" value={newLabel}
                    onChange={e => setNewLabel(e.target.value)}
                    placeholder="예) 서울 IDC, 사무실 LAN" />
                </div>
                {addErr && (
                  <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{addErr}</p>
                )}
              </div>

              <div className="flex gap-3 mt-6">
                <button className="btn-secondary flex-1" onClick={() => { setAddOpen(false); setAddErr('') }}>취소</button>
                <button className="btn-primary flex-1" onClick={handleAdd} disabled={!newCidr}>추가</button>
              </div>
            </div>
          </div>
        )}
      </Layout>
    </>
  )
}
