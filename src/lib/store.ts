// ─── Types ───────────────────────────────────────────────────────────────────
export type IpStatus = 'free' | 'used' | 'reserved'

export interface IpEntry {
  status: IpStatus
  desc: string
  updatedAt?: string
}

export interface Subnet {
  cidr: string
  label: string
}

export interface AppData {
  auth: { username: string; passwordHash: string }
  subnets: Subnet[]
  ipData: Record<string, IpEntry>
}

// ─── Constants ───────────────────────────────────────────────────────────────
const KEY = 'netipm_v1'
const SESSION_KEY = 'netipm_session'

// Default admin: admin / Axgate2026!
const DEFAULT_HASH = 'c7f6e5d4b3a2918273645506172839401a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d'

// ─── Hash (SHA-256 + salt, client-side) ──────────────────────────────────────
export async function hashPassword(pw: string): Promise<string> {
  const enc = new TextEncoder()
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(pw + 'netipm_s4lt_2026'))
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function verifyPassword(pw: string, hash: string): Promise<boolean> {
  // handle legacy default
  if (hash === DEFAULT_HASH) return pw === 'Axgate2026!'
  return (await hashPassword(pw)) === hash
}

// ─── Load / Save ─────────────────────────────────────────────────────────────
function defaultData(): AppData {
  return {
    auth: { username: 'admin', passwordHash: DEFAULT_HASH },
    subnets: [],
    ipData: {},
  }
}

export function loadData(): AppData {
  if (typeof window === 'undefined') return defaultData()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) { const d = defaultData(); saveData(d); return d }
    return JSON.parse(raw) as AppData
  } catch {
    const d = defaultData(); saveData(d); return d
  }
}

export function saveData(data: AppData): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(KEY, JSON.stringify(data))
}

// ─── Session ─────────────────────────────────────────────────────────────────
export function setSession(username: string): void {
  sessionStorage.setItem(SESSION_KEY, username)
}

export function getSession(): string | null {
  if (typeof window === 'undefined') return null
  return sessionStorage.getItem(SESSION_KEY)
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY)
}

// ─── IP utils ────────────────────────────────────────────────────────────────
export function parseSubnetHosts(cidr: string): string[] {
  const [ipStr, prefStr] = cidr.split('/')
  const prefix = parseInt(prefStr)
  if (!ipStr || isNaN(prefix) || prefix < 16 || prefix > 32) return []
  const octs = ipStr.split('.').map(Number)
  if (octs.length !== 4 || octs.some(o => isNaN(o) || o < 0 || o > 255)) return []
  const base = ((octs[0] << 24) | (octs[1] << 16) | (octs[2] << 8) | octs[3]) >>> 0
  const mask = prefix === 32 ? 0xffffffff : (~(0xffffffff >>> prefix)) >>> 0
  const network = (base & mask) >>> 0
  const count = Math.pow(2, 32 - prefix)
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    const n = (network + i) >>> 0
    out.push(`${(n>>>24)&255}.${(n>>>16)&255}.${(n>>>8)&255}.${n&255}`)
  }
  return out
}

export function prefixToMask(prefix: number): string {
  if (prefix === 32) return '255.255.255.255'
  const m = (~(0xffffffff >>> prefix)) >>> 0
  return `${(m>>>24)&255}.${(m>>>16)&255}.${(m>>>8)&255}.${m&255}`
}

export function getNextFreeIp(cidr: string, ipData: Record<string, IpEntry>): string | null {
  const hosts = parseSubnetHosts(cidr)
  for (let i = 1; i < hosts.length - 1; i++) {
    const e = ipData[hosts[i]]
    if (!e || e.status === 'free') return hosts[i]
  }
  return null
}

export function initSubnetIps(cidr: string, ipData: Record<string, IpEntry>): Record<string, IpEntry> {
  const hosts = parseSubnetHosts(cidr)
  const out = { ...ipData }
  hosts.forEach(ip => { if (!out[ip]) out[ip] = { status: 'free', desc: '' } })
  if (hosts.length > 1) {
    if (!out[hosts[0]] || out[hosts[0]].status === 'free')
      out[hosts[0]] = { status: 'reserved', desc: 'Network address' }
    if (!out[hosts[hosts.length - 1]] || out[hosts[hosts.length - 1]].status === 'free')
      out[hosts[hosts.length - 1]] = { status: 'reserved', desc: 'Broadcast address' }
  }
  return out
}

export function validateCidr(cidr: string): boolean {
  const [ipStr, prefStr] = cidr.trim().split('/')
  if (!ipStr || !prefStr) return false
  const prefix = parseInt(prefStr)
  if (isNaN(prefix) || prefix < 16 || prefix > 32) return false
  const octs = ipStr.split('.').map(Number)
  return octs.length === 4 && octs.every(o => !isNaN(o) && o >= 0 && o <= 255)
}
