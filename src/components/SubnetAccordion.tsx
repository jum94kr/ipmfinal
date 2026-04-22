import { useState, useCallback } from 'react'
import { ChevronRight, X, Pencil } from 'lucide-react'
import { IpEntry, IpStatus, parseSubnetHosts, saveData, loadData } from '../lib/store'

interface Props {
  cidr: string
  label: string
  ipData: Record<string, IpEntry>
  onUpdate: (ip: string, status: IpStatus, desc: string) => void
  onDelete: (cidr: string) => void
}

interface EditModal { ip: string; status: IpStatus; desc: string }

const STATUS_STYLE: Record<IpStatus, { cell: string; dot: string }> = {
  free:     { cell: 'bg-white border-ap-g100 text-ap-g400 hover:border-ap-g300',          dot: 'bg-ap-g300' },
  used:     { cell: 'bg-green-50 border-green-200 text-green-800 hover:border-green-400',  dot: 'bg-green-500' },
  reserved: { cell: 'bg-amber-50 border-amber-200 text-amber-800 hover:border-amber-400', dot: 'bg-amber-400' },
}

export default function SubnetAccordion({ cidr, label, ipData, onUpdate, onDelete }: Props) {
  const [open, setOpen]   = useState(true)
  const [edit, setEdit]   = useState<EditModal | null>(null)
  const [saving, setSaving] = useState(false)

  const hosts    = parseSubnetHosts(cidr)
  const used     = hosts.filter(ip => ipData[ip]?.status === 'used').length
  const reserved = hosts.filter(ip => ipData[ip]?.status === 'reserved').length
  const free     = hosts.length - used - reserved

  const handleRelease = useCallback((ip: string, e: React.MouseEvent) => {
    e.stopPropagation()
    onUpdate(ip, 'free', '')
  }, [onUpdate])

  const openEdit = useCallback((ip: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const d = ipData[ip] || { status: 'free', desc: '' }
    setEdit({ ip, status: d.status, desc: d.desc })
  }, [ipData])

  async function saveEdit() {
    if (!edit) return
    setSaving(true)
    onUpdate(edit.ip, edit.status, edit.desc)
    setSaving(false)
    setEdit(null)
  }

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-5 py-4 hover:bg-ap-g50 transition-colors text-left"
      >
        <ChevronRight size={15}
          className={`text-ap-g300 transition-transform duration-200 flex-shrink-0 ${open ? 'rotate-90' : ''}`} />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-ap-g800 text-[15px]">{cidr}</span>
            {label && <span className="tag-gray">{label}</span>}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-ap-g400 flex-shrink-0">
          <span><span className="font-semibold text-green-600">{used}</span> 사용중</span>
          <span><span className="font-semibold text-amber-500">{reserved}</span> 예약</span>
          <span><span className="font-semibold text-ap-g500">{free}</span> 미사용</span>
          <span className="text-ap-g200">|</span>
          <span className="text-ap-g400">{hosts.length}개</span>
        </div>

        <button
          onClick={e => { e.stopPropagation(); onDelete(cidr) }}
          className="ml-3 p-1 rounded hover:bg-red-50 text-ap-g300 hover:text-red-400 transition-colors flex-shrink-0"
          title="대역 삭제"
        >
          <X size={14} />
        </button>
      </button>

      {/* Progress */}
      {open && (
        <div className="px-5">
          <div className="h-0.5 bg-ap-g100 rounded-full overflow-hidden">
            <div className="flex h-full">
              <div className="bg-green-400 transition-all duration-500"
                style={{ width: `${hosts.length ? (used / hosts.length) * 100 : 0}%` }} />
              <div className="bg-amber-300 transition-all duration-500"
                style={{ width: `${hosts.length ? (reserved / hosts.length) * 100 : 0}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Accordion body */}
      <div className={`acc-wrap ${open ? 'open' : ''}`}>
        <div className="acc-inner">
          <div className="px-5 py-4 grid gap-1.5"
            style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))' }}>
            {hosts.map(ip => {
              const entry  = ipData[ip]
              const status: IpStatus = entry?.status ?? 'free'
              const desc   = entry?.desc ?? ''
              const lastOct = ip.split('.').pop()
              const s = STATUS_STYLE[status]

              return (
                <div key={ip}
                  className={`group relative flex items-center gap-2 px-2.5 py-2 rounded-lg border cursor-pointer transition-all ${s.cell}`}
                  title={`${ip}${desc ? ' · ' + desc : ''}`}
                  onClick={e => openEdit(ip, e)}
                >
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
                  <span className="font-mono text-xs flex-1 truncate">.{lastOct}</span>
                  {desc && (
                    <span className="text-[10px] opacity-50 truncate max-w-[52px]">{desc}</span>
                  )}

                  {/* Actions on hover */}
                  <div className="absolute right-1.5 top-1/2 -translate-y-1/2 hidden group-hover:flex items-center gap-0.5">
                    <button
                      className="p-0.5 rounded hover:bg-white/80"
                      onClick={e => openEdit(ip, e)}
                      title="편집"
                    >
                      <Pencil size={10} className="text-ap-g400" />
                    </button>
                    {status === 'used' && (
                      <button
                        className="p-0.5 rounded hover:bg-white/80"
                        onClick={e => handleRelease(ip, e)}
                        title="미사용으로 해제"
                      >
                        <X size={10} className="text-red-400" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {edit && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setEdit(null)}>
          <div className="bg-white rounded-apple-lg shadow-lg w-full max-w-xs p-6"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-[15px] font-semibold text-ap-g800">{edit.ip}</span>
              <button onClick={() => setEdit(null)} className="btn-ghost p-1"><X size={15} /></button>
            </div>

            <div className="mb-4">
              <label className="lbl">상태</label>
              <div className="grid grid-cols-3 gap-2">
                {(['free', 'used', 'reserved'] as IpStatus[]).map(s => (
                  <button key={s}
                    onClick={() => setEdit(m => m ? { ...m, status: s } : m)}
                    className={`py-2 rounded-lg border text-xs font-medium transition-all
                      ${edit.status === s
                        ? 'border-ap-blue bg-ap-blue-lt text-ap-blue'
                        : 'border-ap-g200 bg-ap-g50 text-ap-g500 hover:bg-ap-g100'}`}>
                    {s === 'free' ? '미사용' : s === 'used' ? '사용중' : '예약'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-5">
              <label className="lbl">설명</label>
              <input className="input-field" value={edit.desc}
                onChange={e => setEdit(m => m ? { ...m, desc: e.target.value } : m)}
                placeholder="장비명, 용도 등"
                autoFocus
                onKeyDown={e => e.key === 'Enter' && saveEdit()} />
            </div>

            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setEdit(null)}>취소</button>
              <button className="btn-primary flex-1" onClick={saveEdit} disabled={saving}>저장</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
