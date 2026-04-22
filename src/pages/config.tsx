import { useEffect, useState } from 'react'
import Head from 'next/head'
import Layout from '../components/Layout'
import { loadData, saveData, getNextFreeIp, IpEntry, Subnet } from '../lib/store'
import { genBasic, genDcube, genSnat, genStaticRoute } from '../lib/axgate'
import { Zap, Copy, Check } from 'lucide-react'

type Template = 'basic' | 'dcube-center' | 'dcube-branch' | 'snat' | 'static-route'

const TEMPLATES: { type: Template; label: string; desc: string }[] = [
  { type: 'basic',        label: '기본 접속 설정',    desc: '인터페이스 · 계정 · SNAT · VTY' },
  { type: 'dcube-center', label: 'Dcube VPN (센터)', desc: 'IPSec + Dcube · Center 측' },
  { type: 'dcube-branch', label: 'Dcube VPN (지점)', desc: 'IPSec + Dcube · Branch 측' },
  { type: 'snat',         label: 'SNAT 정책',        desc: '출발지 NAT · PAT 설정' },
  { type: 'static-route', label: '정적 라우팅',       desc: 'ip route 설정' },
]

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <label className="lbl">{label}</label>
      <input className="input-field font-mono text-xs" value={value}
        onChange={e => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  )
}

export default function ConfigPage() {
  const [subnets, setSubnets] = useState<Subnet[]>([])
  const [ipData, setIpData]   = useState<Record<string, IpEntry>>({})
  const [activeCidr, setActiveCidr] = useState('')
  const [tpl, setTpl]         = useState<Template>('basic')
  const [config, setConfig]   = useState('')
  const [assignedIp, setAssignedIp] = useState('')
  const [copied, setCopied]   = useState(false)

  // Params
  const [hostname,  setHostname]  = useState('AXGATE-FW')
  const [adminUser, setAdminUser] = useState('axroot')
  const [adminPass, setAdminPass] = useState('Axgate12#$')
  const [sshPort,   setSshPort]   = useState('2222')
  const [httpPort,  setHttpPort]  = useState('8080')
  const [httpsPort, setHttpsPort] = useState('4433')
  const [wanIface,  setWanIface]  = useState('eth0')
  const [lanIface,  setLanIface]  = useState('eth1')
  const [gateway,   setGateway]   = useState('')
  const [snatOn,    setSnatOn]    = useState(true)
  const [dcLocalIp,   setDcLocalIp]   = useState('172.16.1.254')
  const [dcLocalCidr, setDcLocalCidr] = useState('172.16.1.0/24')
  const [dcRemoteIp,  setDcRemoteIp]  = useState('')
  const [dcRemoteNet, setDcRemoteNet] = useState('')
  const [dcGw,        setDcGw]        = useState('172.16.1.1')
  const [vpnKey,      setVpnKey]      = useState('cafe1234')
  const [routeDest,   setRouteDest]   = useState('0.0.0.0/0')
  const [routeGw,     setRouteGw]     = useState('')

  useEffect(() => {
    const d = loadData()
    setSubnets(d.subnets)
    setIpData(d.ipData)
    if (d.subnets.length > 0) setActiveCidr(d.subnets[0].cidr)
  }, [])

  function generate() {
    if (!activeCidr) return
    const ip = getNextFreeIp(activeCidr, ipData)
    if (!ip) { alert('사용 가능한 IP가 없습니다.'); return }

    let cfg = ''
    if (tpl === 'basic')
      cfg = genBasic({ ip, cidr: activeCidr, hostname, wanIface, lanIface, gateway, sshPort: +sshPort, httpPort: +httpPort, httpsPort: +httpsPort, username: adminUser, password: adminPass, snatEnable: snatOn })
    else if (tpl === 'dcube-center' || tpl === 'dcube-branch')
      cfg = genDcube({ role: tpl === 'dcube-center' ? 'center' : 'branch', localIp: ip, localCidr: activeCidr, dcubeLocalIp: dcLocalIp, dcubeLocalCidr: dcLocalCidr, dcubeRemoteIp: dcRemoteIp, remoteNetwork: dcRemoteNet, remoteGateway: dcGw, vpnKey, hostname, wanIface, lanIface })
    else if (tpl === 'snat')
      cfg = genSnat({ internalCidr: activeCidr, natIp: ip })
    else if (tpl === 'static-route')
      cfg = genStaticRoute({ destination: routeDest, gateway: routeGw || ip })

    setConfig(cfg)
    setAssignedIp(ip)

    // Mark IP as used
    const d = loadData()
    d.ipData[ip] = { status: 'used', desc: `${tpl} 자동생성`, updatedAt: new Date().toISOString() }
    saveData(d)
    setIpData(prev => ({ ...prev, [ip]: { status: 'used', desc: `${tpl} 자동생성` } }))
  }

  function copy() {
    navigator.clipboard?.writeText(config)
    setCopied(true); setTimeout(() => setCopied(false), 1500)
  }

  const isBasicFamily = tpl === 'basic' || tpl === 'dcube-center' || tpl === 'dcube-branch'
  const isDcube = tpl === 'dcube-center' || tpl === 'dcube-branch'

  return (
    <>
      <Head><title>NetIPM · 설정 자동생성</title></Head>
      <Layout>
        <h1 className="text-xl font-semibold text-ap-g800 tracking-tight mb-6">AXGATE 설정 자동생성</h1>

        <div className="grid gap-6" style={{ gridTemplateColumns: '300px 1fr' }}>
          {/* Left */}
          <div className="space-y-4">
            {/* Template */}
            <div className="card p-4">
              <p className="lbl mb-3">템플릿</p>
              <div className="space-y-1.5">
                {TEMPLATES.map(t => (
                  <button key={t.type}
                    onClick={() => { setTpl(t.type); setConfig(''); setAssignedIp('') }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border transition-all
                      ${tpl === t.type ? 'bg-ap-blue-lt border-ap-blue/40 text-ap-blue' : 'border-ap-g100 hover:bg-ap-g50 text-ap-g700'}`}>
                    <div className="font-medium text-sm">{t.label}</div>
                    <div className="text-xs opacity-60 mt-0.5">{t.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Subnet select */}
            <div className="card p-4">
              <p className="lbl mb-3">서브넷 (IP 자동 할당)</p>
              {subnets.length === 0
                ? <p className="text-sm text-ap-g400">대시보드에서 서브넷을 추가하세요.</p>
                : (
                  <div className="flex flex-wrap gap-1.5">
                    {subnets.map(s => {
                      const next = getNextFreeIp(s.cidr, ipData)
                      return (
                        <button key={s.cidr} onClick={() => setActiveCidr(s.cidr)}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-mono transition-all
                            ${activeCidr === s.cidr ? 'bg-ap-blue-lt border-ap-blue/40 text-ap-blue' : 'bg-ap-g50 border-ap-g200 text-ap-g500 hover:bg-ap-g100'}`}>
                          {s.cidr}
                          {next
                            ? <span className="ml-1 opacity-50">→.{next.split('.').pop()}</span>
                            : <span className="ml-1 text-red-400">없음</span>}
                        </button>
                      )
                    })}
                  </div>
                )}
            </div>

            {/* Params */}
            <div className="card p-4">
              <p className="lbl mb-3">파라미터</p>
              <div className="space-y-3">
                {isBasicFamily && (
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Hostname"    value={hostname}  onChange={setHostname} />
                    <Field label="Admin User"  value={adminUser} onChange={setAdminUser} />
                    <Field label="Admin PW"    value={adminPass} onChange={setAdminPass} />
                    <Field label="SSH Port"    value={sshPort}   onChange={setSshPort} />
                    <Field label="HTTP Port"   value={httpPort}  onChange={setHttpPort} />
                    <Field label="HTTPS Port"  value={httpsPort} onChange={setHttpsPort} />
                    <Field label="WAN I/F"     value={wanIface}  onChange={setWanIface}  placeholder="eth0" />
                    <Field label="LAN I/F"     value={lanIface}  onChange={setLanIface}  placeholder="eth1" />
                  </div>
                )}
                {tpl === 'basic' && (
                  <>
                    <Field label="Default GW (선택)" value={gateway} onChange={setGateway} placeholder="10.x.x.1" />
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={snatOn} onChange={e => setSnatOn(e.target.checked)} className="w-4 h-4 rounded accent-ap-blue" />
                      <span className="text-sm text-ap-g600">SNAT 프로파일 포함</span>
                    </label>
                  </>
                )}
                {isDcube && (
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-ap-g100">
                    <Field label="Dcube 로컬 IP"   value={dcLocalIp}   onChange={setDcLocalIp}   placeholder="172.16.1.254" />
                    <Field label="Dcube CIDR"       value={dcLocalCidr} onChange={setDcLocalCidr} placeholder="172.16.1.0/24" />
                    {tpl === 'dcube-branch' && <Field label="센터 WAN IP" value={dcRemoteIp} onChange={setDcRemoteIp} placeholder="200.30.201.1" />}
                    <Field label="상대 네트워크"   value={dcRemoteNet} onChange={setDcRemoteNet} placeholder="192.168.1.0/24" />
                    <Field label="Dcube GW"         value={dcGw}        onChange={setDcGw}        placeholder="172.16.1.1" />
                    <Field label="VPN Key"          value={vpnKey}      onChange={setVpnKey} />
                  </div>
                )}
                {tpl === 'snat' && <p className="text-sm text-ap-g400">다음 사용 가능한 IP로 SNAT 정책을 생성합니다.</p>}
                {tpl === 'static-route' && (
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="목적지" value={routeDest} onChange={setRouteDest} placeholder="0.0.0.0/0" />
                    <div>
                      <Field label="Gateway" value={routeGw} onChange={setRouteGw} placeholder="빈칸=자동" />
                      <p className="text-[11px] text-ap-g400 mt-1">비워두면 자동 할당 IP 사용</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button onClick={generate} className="btn-primary w-full flex items-center justify-center gap-2 py-3">
              <Zap size={15} /> 설정 생성
            </button>
          </div>

          {/* Right: output */}
          <div className="card overflow-hidden flex flex-col" style={{ minHeight: 560 }}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-ap-g100">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-ap-g700">생성된 설정</span>
                {assignedIp && config && <span className="tag-green font-mono">{assignedIp} 할당됨</span>}
              </div>
              {config && (
                <button onClick={copy} className="btn-ghost flex items-center gap-1.5 text-xs">
                  {copied ? <><Check size={12} className="text-green-500" />복사됨</> : <><Copy size={12} />복사</>}
                </button>
              )}
            </div>

            {config ? (
              <pre className="flex-1 p-5 text-xs font-mono leading-relaxed overflow-auto text-ap-g600 bg-ap-g50"
                style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {config.split('\n').map((line, i) => {
                  if (line.startsWith('!'))                              return <span key={i} className="text-ap-g300">{line}{'\n'}</span>
                  if (/^(interface|hostname|security-zone)/.test(line))  return <span key={i} className="text-green-700 font-semibold">{line}{'\n'}</span>
                  if (/ip address|ip route|username/.test(line))         return <span key={i} className="text-ap-blue font-semibold">{line}{'\n'}</span>
                  if (/action pass|enable$/.test(line.trim()))           return <span key={i} className="text-amber-600">{line}{'\n'}</span>
                  return <span key={i}>{line}{'\n'}</span>
                })}
              </pre>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-ap-g300 gap-3">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
                  <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
                </svg>
                <span className="text-sm text-ap-g400">설정 생성 버튼을 클릭하세요</span>
              </div>
            )}
          </div>
        </div>
      </Layout>
    </>
  )
}
