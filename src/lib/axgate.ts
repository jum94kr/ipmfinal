import { prefixToMask } from './store'

function getPrefix(cidr: string) { return parseInt(cidr.split('/')[1] || '24') }
function ts() { return new Date().toLocaleString('ko-KR') }

// ─── 기본 접속 설정 ──────────────────────────────────────────────────────────
export interface BasicParams {
  ip: string; cidr: string
  hostname?: string; wanIface?: string; lanIface?: string; gateway?: string
  sshPort?: number; httpPort?: number; httpsPort?: number
  username?: string; password?: string
  trustZone?: string; untrustZone?: string; snatEnable?: boolean
}

export function genBasic(p: BasicParams): string {
  const {
    ip, cidr,
    hostname = 'AXGATE-FW', lanIface = 'eth1', wanIface = 'eth0', gateway = '',
    sshPort = 2222, httpPort = 8080, httpsPort = 4433,
    username = 'axroot', password = 'Axgate12#$',
    trustZone = 'trust', untrustZone = 'untrust', snatEnable = true,
  } = p
  const prefix = getPrefix(cidr)
  return `! ============================================================
! AXGATE Firewall 기본 접속 설정
! 생성: ${ts()}  /  할당 IP: ${ip}/${prefix}
! ============================================================
!
hostname ${hostname}
!
! --- 사용자 계정 ---
username ${username} privilege 15 password ${password}
!
! --- 관리 접속 환경 ---
line vty
 exec-timeout 10 0
 login server priority local
 ssh port ${sshPort}
 http port ${httpPort}
 http secure-port ${httpsPort}
!
! --- 인터페이스 ---
interface ${lanIface}
 description LAN
 ip address ${ip}/${prefix}
 security-zone ${trustZone}
 no shutdown
!
interface ${wanIface}
 description WAN
 ip address dhcp
 security-zone ${untrustZone}
 no shutdown
!
! --- Security Zone ---
security-zone ${trustZone}
security-zone ${untrustZone}
!
! --- 기본 라우팅 ---
${gateway ? `ip route 0.0.0.0/0 ${gateway}` : `! ip route 0.0.0.0/0 <GATEWAY_IP>  <- 입력 필요`}
!
${snatEnable
? `! --- SNAT 프로파일 ---
ip snat profile 10
 source ${cidr} destination any dynamic auto prio 1
!
! --- 보안 정책 (trust → untrust) ---
ip security policy from ${trustZone} to ${untrustZone} 100
 source ${cidr}
 destination any
 snat-profile 10
 tcp-mss 1300
 action pass log
 enable
!`
: `! --- 보안 정책 (trust → untrust) ---
ip security policy from ${trustZone} to ${untrustZone} 100
 source ${cidr}
 destination any
 tcp-mss 1300
 action pass log
 enable
!`}
! --- 공통 보안 파라미터 ---
security parameters
 no offloading
 session-timeout generic 1800
 session-timeout icmp 10
 session-timeout tcp 3600
 session-timeout udp 60
 logging firewall session-open default-drop
!
! --- 로깅 ---
logging
 memory system severity informational
 memory audit
 memory session
 memory application
 memory ipsec
 file option size 10 alert 7 purge 5
 file system audit
!
write
`
}

// ─── Dcube VPN ───────────────────────────────────────────────────────────────
export interface DcubeParams {
  role: 'center' | 'branch'
  localIp: string; localCidr: string
  dcubeIface?: string; dcubeLocalIp: string; dcubeLocalCidr: string
  dcubeRemoteIp?: string; remoteNetwork: string; remoteGateway: string
  vpnKey?: string; hostname?: string; wanIface?: string; lanIface?: string
  trustZone?: string; dvpnZone?: string; untrustZone?: string
}

export function genDcube(p: DcubeParams): string {
  const {
    role, localIp, localCidr,
    dcubeIface = 'dcb1', dcubeLocalIp, dcubeLocalCidr,
    dcubeRemoteIp = '', remoteNetwork, remoteGateway,
    vpnKey = 'cafe1234', hostname = role === 'center' ? 'CENTER-FW' : 'BRANCH-FW',
    wanIface = 'eth1', lanIface = 'eth0',
    trustZone = 'trust', dvpnZone = 'dvpn', untrustZone = 'untrust',
  } = p
  const lp = getPrefix(localCidr), dp = getPrefix(dcubeLocalCidr)
  return `! ============================================================
! AXGATE Dcube VPN — ${role === 'center' ? '센터(Center)' : '지점(Branch)'}
! 생성: ${ts()}
! ============================================================
!
hostname ${hostname}
!
interface ${lanIface}
 description LAN
 ip address ${localIp}/${lp}
 security-zone ${trustZone}
 no shutdown
!
interface ${wanIface}
 description WAN
 ip address dhcp
 security-zone ${untrustZone}
 no shutdown
!
interface ${dcubeIface}
 dcube heartbeat interval 1000 threshold 3
 dcube proto esp
 dcube transform encrypt
${role === 'branch' && dcubeRemoteIp
  ? ` dcube destination ${dcubeRemoteIp}`
  : ` ! dcube destination <CENTER_WAN_IP>`}
 dcube key ${vpnKey}
 dcube version 2
 dcube ike aes256 sha256 ipsec aes256 sha256
 dcube source <WAN_IP>
 ip address ${dcubeLocalIp}/${dp}
 security-zone ${dvpnZone}
 no shutdown
!
ip route ${remoteNetwork} ${remoteGateway}
!
ip security policy from ${trustZone} to ${dvpnZone} 100
 source ${localCidr}
 destination ${remoteNetwork}
 tcp-mss 1300
 action pass log
 enable
!
ip security policy from ${dvpnZone} to ${trustZone} 100
 source ${remoteNetwork}
 destination ${localCidr}
 tcp-mss 1300
 action pass log
 enable
!
write
`
}

// ─── SNAT ────────────────────────────────────────────────────────────────────
export function genSnat(p: { internalCidr: string; natIp: string; trustZone?: string; untrustZone?: string }): string {
  const { internalCidr, natIp, trustZone = 'trust', untrustZone = 'untrust' } = p
  return `! --- SNAT 정책 ---
!
ip snat profile 10
 source ${internalCidr} destination any dynamic auto prio 1
!
ip security policy from ${trustZone} to ${untrustZone} 100
 source ${internalCidr}
 destination any
 snat-profile 10
 tcp-mss 1300
 action pass log
 enable
!
! NAT 정책 방식 참고 (병행 사용 비권장)
ip nat policy from ${trustZone} to ${untrustZone} 100
 source ${internalCidr}
 destination any
 nat-type snat
 ip-address ${natIp}
 prio 1
 enable
!
write
`
}

// ─── 정적 라우팅 ─────────────────────────────────────────────────────────────
export function genStaticRoute(p: { destination: string; gateway: string; metric?: number }): string {
  const { destination, gateway, metric = 0 } = p
  return `! --- 정적 라우팅 ---
!
ip route ${destination} ${gateway}${metric > 0 ? ` ${metric}` : ''}
!
! show ip route
! show ip route ${destination}
!
write
`
}
