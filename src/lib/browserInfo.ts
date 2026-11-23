export interface InfoItem {
  label: string
  value: string
}

export interface InfoSection {
  id: string
  title: string
  items: InfoItem[]
}

export interface FeatureSupport {
  name: string
  supported: boolean
}

export interface HighEntropyInfo {
  platformVersion?: string
  architecture?: string
  bitness?: string
  model?: string
  fullVersionList?: { brand: string; version: string }[]
}

interface UADataBrand {
  brand: string
  version: string
}

interface NavigatorUAData {
  brands: UADataBrand[]
  mobile: boolean
  platform: string
  getHighEntropyValues(hints: string[]): Promise<Record<string, unknown>>
}

interface NetworkInformation {
  effectiveType?: string
  downlink?: number
  rtt?: number
  saveData?: boolean
}

interface ExtendedNavigator extends Navigator {
  userAgentData?: NavigatorUAData
  deviceMemory?: number
  connection?: NetworkInformation
}

interface ParsedUserAgent {
  browser: string
  version: string
  os: string
}

const UNKNOWN = 'Tidak diketahui'
const UNSUPPORTED = 'Tidak didukung browser ini'

const BROWSER_PATTERNS: readonly [string, RegExp][] = [
  ['Microsoft Edge', /Edg(?:e|A|iOS)?\/([\d.]+)/],
  ['Opera', /(?:OPR|OPiOS)\/([\d.]+)/],
  ['Samsung Internet', /SamsungBrowser\/([\d.]+)/],
  ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/],
  ['Chrome', /(?:Chrome|CriOS)\/([\d.]+)/],
  ['Safari', /Version\/([\d.]+).*Safari/],
]

function nav(): ExtendedNavigator {
  return navigator as ExtendedNavigator
}

function detectOs(ua: string): string {
  const windows = ua.match(/Windows NT ([\d.]+)/)
  if (windows) return windows[1] === '10.0' ? 'Windows 10/11' : `Windows NT ${windows[1]}`
  const android = ua.match(/Android ([\d.]+)/)
  if (android) return `Android ${android[1]}`
  const ios = ua.match(/(iPhone|iPad|iPod).*? OS ([\d_]+)/)
  if (ios) return `${ios[1] === 'iPad' ? 'iPadOS' : 'iOS'} ${ios[2]?.replace(/_/g, '.')}`
  const mac = ua.match(/Mac OS X ([\d_.]+)/)
  if (mac) return `macOS ${mac[1]?.replace(/_/g, '.')}`
  if (/CrOS/.test(ua)) return 'ChromeOS'
  if (/Linux/.test(ua)) return 'Linux'
  return UNKNOWN
}

export function parseUserAgent(ua: string): ParsedUserAgent {
  for (const [browser, pattern] of BROWSER_PATTERNS) {
    const match = ua.match(pattern)
    if (match?.[1]) return { browser, version: match[1], os: detectOs(ua) }
  }
  return { browser: UNKNOWN, version: UNKNOWN, os: detectOs(ua) }
}

export async function getHighEntropyInfo(): Promise<HighEntropyInfo | null> {
  const uaData = nav().userAgentData
  if (!uaData || typeof uaData.getHighEntropyValues !== 'function') return null
  try {
    const values = await uaData.getHighEntropyValues(['platformVersion', 'architecture', 'bitness', 'model', 'fullVersionList'])
    const text = (key: string): string | undefined => (typeof values[key] === 'string' ? (values[key] as string) : undefined)
    const list = Array.isArray(values.fullVersionList)
      ? values.fullVersionList.filter(
          (item): item is UADataBrand =>
            typeof item === 'object' && item !== null && typeof item.brand === 'string' && typeof item.version === 'string',
        )
      : undefined
    return {
      platformVersion: text('platformVersion'),
      architecture: text('architecture'),
      bitness: text('bitness'),
      model: text('model'),
      fullVersionList: list,
    }
  } catch {
    return null
  }
}

function yesNo(value: boolean): string {
  return value ? 'Ya' : 'Tidak'
}

function matches(query: string): boolean {
  return typeof matchMedia === 'function' && matchMedia(query).matches
}

function formatUtcOffset(date: Date): string {
  const offset = -date.getTimezoneOffset()
  const sign = offset >= 0 ? '+' : '−'
  const hours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0')
  const minutes = String(Math.abs(offset) % 60).padStart(2, '0')
  return `UTC${sign}${hours}:${minutes}`
}

function refineOs(os: string, platform: string | undefined, extra: HighEntropyInfo | null): string {
  if (platform === 'Windows' && extra?.platformVersion) {
    const major = Number(extra.platformVersion.split('.')[0])
    return major >= 13 ? 'Windows 11' : major > 0 ? 'Windows 10' : os
  }
  if (platform === 'macOS' && extra?.platformVersion) return `macOS ${extra.platformVersion}`
  return os
}

function refineBrowserVersion(parsed: ParsedUserAgent, extra: HighEntropyInfo | null): string {
  const brand = extra?.fullVersionList?.find((item) => parsed.browser.includes(item.brand.replace('Google ', '')))
  return brand?.version ?? parsed.version
}

export function collectBrowserInfo(extra: HighEntropyInfo | null, viewport: { width: number; height: number }): InfoSection[] {
  const navigatorInfo = nav()
  const ua = navigatorInfo.userAgent
  const parsed = parseUserAgent(ua)
  const uaData = navigatorInfo.userAgentData
  const connection = navigatorInfo.connection
  const now = new Date()
  const resolved = Intl.DateTimeFormat().resolvedOptions()
  const orientation = typeof screen.orientation?.type === 'string' ? screen.orientation.type : UNKNOWN

  const browserItems: InfoItem[] = [
    { label: 'Browser', value: parsed.browser },
    { label: 'Versi', value: refineBrowserVersion(parsed, extra) },
    { label: 'Sistem operasi', value: refineOs(parsed.os, uaData?.platform, extra) },
    { label: 'Perangkat mobile', value: uaData ? yesNo(uaData.mobile) : yesNo(/Mobi|Android|iPhone|iPad/.test(ua)) },
  ]
  if (extra?.architecture) {
    browserItems.push({ label: 'Arsitektur', value: `${extra.architecture}${extra.bitness ? ` (${extra.bitness}-bit)` : ''}` })
  }
  if (extra?.model) browserItems.push({ label: 'Model perangkat', value: extra.model })
  browserItems.push({ label: 'User agent', value: ua })

  return [
    { id: 'browser', title: 'Browser & sistem', items: browserItems },
    {
      id: 'screen',
      title: 'Layar',
      items: [
        { label: 'Resolusi layar', value: `${screen.width} × ${screen.height} px` },
        { label: 'Area tersedia', value: `${screen.availWidth} × ${screen.availHeight} px` },
        { label: 'Ukuran jendela', value: `${viewport.width} × ${viewport.height} px` },
        { label: 'Device pixel ratio', value: String(window.devicePixelRatio) },
        { label: 'Kedalaman warna', value: `${screen.colorDepth}-bit` },
        { label: 'Orientasi', value: orientation },
        { label: 'Titik sentuh maksimal', value: String(navigatorInfo.maxTouchPoints) },
      ],
    },
    {
      id: 'locale',
      title: 'Bahasa & waktu',
      items: [
        { label: 'Bahasa utama', value: navigatorInfo.language || UNKNOWN },
        { label: 'Daftar bahasa', value: navigatorInfo.languages.join(', ') || UNKNOWN },
        { label: 'Zona waktu', value: resolved.timeZone || UNKNOWN },
        { label: 'Offset UTC', value: formatUtcOffset(now) },
        { label: 'Locale Intl', value: resolved.locale },
        { label: 'Contoh tanggal', value: new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'short' }).format(now) },
        { label: 'Contoh angka', value: new Intl.NumberFormat().format(1234567.89) },
      ],
    },
    {
      id: 'device',
      title: 'Perangkat & jaringan',
      items: [
        { label: 'Inti CPU (logis)', value: navigatorInfo.hardwareConcurrency ? String(navigatorInfo.hardwareConcurrency) : UNKNOWN },
        { label: 'Memori perangkat', value: navigatorInfo.deviceMemory ? `± ${navigatorInfo.deviceMemory} GB` : UNSUPPORTED },
        { label: 'Status online', value: yesNo(navigatorInfo.onLine) },
        { label: 'Jenis koneksi', value: connection?.effectiveType ? connection.effectiveType.toUpperCase() : UNSUPPORTED },
        { label: 'Perkiraan kecepatan', value: connection?.downlink !== undefined ? `${connection.downlink} Mbps` : UNSUPPORTED },
        { label: 'Perkiraan latensi', value: connection?.rtt !== undefined ? `${connection.rtt} ms` : UNSUPPORTED },
        { label: 'Mode hemat data', value: connection?.saveData !== undefined ? yesNo(connection.saveData) : UNSUPPORTED },
      ],
    },
    {
      id: 'preferences',
      title: 'Preferensi',
      items: [
        { label: 'Tema sistem', value: matches('(prefers-color-scheme: dark)') ? 'Gelap' : 'Terang' },
        { label: 'Kurangi animasi', value: yesNo(matches('(prefers-reduced-motion: reduce)')) },
        { label: 'Kontras tinggi', value: yesNo(matches('(prefers-contrast: more)')) },
        { label: 'Perangkat penunjuk utama', value: matches('(pointer: coarse)') ? 'Sentuh' : matches('(pointer: fine)') ? 'Mouse / trackpad' : UNKNOWN },
        { label: 'Cookie aktif', value: yesNo(navigatorInfo.cookieEnabled) },
        { label: 'Berjalan sebagai aplikasi (PWA)', value: yesNo(matches('(display-mode: standalone)')) },
      ],
    },
  ]
}

function supportsWebGl(type: 'webgl' | 'webgl2'): boolean {
  try {
    const canvas = document.createElement('canvas')
    const context = type === 'webgl2' ? canvas.getContext('webgl2') : canvas.getContext('webgl')
    context?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(context)
  } catch {
    return false
  }
}

export function detectFeatures(): FeatureSupport[] {
  const navigatorInfo = nav()
  const checks: [string, () => boolean][] = [
    ['WebAssembly', () => typeof WebAssembly === 'object'],
    ['Web Worker', () => typeof Worker !== 'undefined'],
    ['Service Worker', () => 'serviceWorker' in navigatorInfo],
    ['Web Crypto', () => window.isSecureContext && typeof crypto?.subtle !== 'undefined'],
    ['WebGL', () => supportsWebGl('webgl')],
    ['WebGL 2', () => supportsWebGl('webgl2')],
    ['WebGPU', () => 'gpu' in navigatorInfo],
    ['OffscreenCanvas', () => typeof OffscreenCanvas !== 'undefined'],
    ['IndexedDB', () => 'indexedDB' in window],
    ['Clipboard API', () => typeof navigatorInfo.clipboard?.writeText === 'function'],
    ['Web Share', () => 'share' in navigatorInfo],
    ['Notifikasi', () => 'Notification' in window],
    ['Geolokasi', () => 'geolocation' in navigatorInfo],
    ['WebRTC', () => 'RTCPeerConnection' in window],
    ['WebSocket', () => 'WebSocket' in window],
    ['Web Bluetooth', () => 'bluetooth' in navigatorInfo],
    ['WebUSB', () => 'usb' in navigatorInfo],
    ['File System Access', () => 'showOpenFilePicker' in window],
    ['View Transitions', () => 'startViewTransition' in document],
    ['BarcodeDetector', () => 'BarcodeDetector' in window],
    ['Intl.Segmenter', () => typeof Intl.Segmenter === 'function'],
    ['Cross-origin isolated', () => window.crossOriginIsolated === true],
  ]
  return checks.map(([name, check]) => {
    try {
      return { name, supported: check() }
    } catch {
      return { name, supported: false }
    }
  })
}
