export interface SubnetInfo {
  inputIp: string
  cidr: number
  cidrNotation: string
  networkAddress: string
  broadcastAddress: string
  subnetMask: string
  wildcardMask: string
  firstHost: string
  lastHost: string
  totalAddresses: number
  usableHosts: number
  ipClass: string
  scope: string
  binaryIp: string
  binaryMask: string
  binaryNetwork: string
}

export function parseIpv4(input: string): number {
  const trimmed = input.trim()
  const parts = trimmed.split('.')
  if (parts.length !== 4) {
    throw new Error('Enter a valid IPv4 address (e.g. 192.168.1.10).')
  }

  let result = 0
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part) || (part.length > 1 && part.startsWith('0'))) {
      throw new Error('Each IPv4 octet must be a number from 0 to 255.')
    }
    const octet = Number(part)
    if (octet < 0 || octet > 255) {
      throw new Error('Each IPv4 octet must be a number from 0 to 255.')
    }
    result = ((result << 8) | octet) >>> 0
  }
  return result
}

export function intToIpv4(value: number): string {
  const unsigned = value >>> 0
  return [
    (unsigned >>> 24) & 255,
    (unsigned >>> 16) & 255,
    (unsigned >>> 8) & 255,
    unsigned & 255,
  ].join('.')
}

export function intToBinaryIpv4(value: number): string {
  const unsigned = value >>> 0
  return [
    (unsigned >>> 24) & 255,
    (unsigned >>> 16) & 255,
    (unsigned >>> 8) & 255,
    unsigned & 255,
  ]
    .map((octet) => octet.toString(2).padStart(8, '0'))
    .join('.')
}

export function cidrToMask(cidr: number): number {
  if (!Number.isInteger(cidr) || cidr < 0 || cidr > 32) {
    throw new Error('CIDR prefix must be a whole number from 0 to 32.')
  }
  if (cidr === 0) return 0
  return (0xffffffff << (32 - cidr)) >>> 0
}

function getIpClass(firstOctet: number): string {
  if (firstOctet < 128) return 'Class A'
  if (firstOctet < 192) return 'Class B'
  if (firstOctet < 224) return 'Class C'
  if (firstOctet < 240) return 'Class D (Multicast)'
  return 'Class E (Reserved)'
}

function getIpScope(ipInt: number): string {
  const a = (ipInt >>> 24) & 255
  const b = (ipInt >>> 16) & 255

  if (a === 10) return 'Private (RFC 1918)'
  if (a === 172 && b >= 16 && b <= 31) return 'Private (RFC 1918)'
  if (a === 192 && b === 168) return 'Private (RFC 1918)'
  if (a === 127) return 'Loopback'
  if (a === 169 && b === 254) return 'Link-Local (APIPA)'
  if (a === 100 && b >= 64 && b <= 127) return 'Shared / CGNAT (RFC 6598)'
  if (a === 0) return 'Current network'
  if (a >= 224 && a <= 239) return 'Multicast'
  if (a >= 240) return 'Reserved'
  return 'Public'
}

export function calculateSubnet(ipInput: string, cidrInput?: number): SubnetInfo {
  let ipPart = ipInput.trim()
  let cidr = cidrInput

  if (ipPart.includes('/')) {
    const [rawIp = '', rawPrefix = '', extra] = ipPart.split('/')
    if (extra !== undefined || !rawPrefix) {
      throw new Error('Invalid CIDR format. Example: 192.168.1.10/24.')
    }
    if (!/^\d{1,2}$/.test(rawPrefix)) {
      throw new Error('CIDR prefix must be a whole number from 0 to 32.')
    }
    ipPart = rawIp
    cidr = Number(rawPrefix)
  }

  if (cidr === undefined) {
    throw new Error('Provide a CIDR prefix from 0 to 32.')
  }

  const ipInt = parseIpv4(ipPart)
  const maskInt = cidrToMask(cidr)
  const wildcardInt = (~maskInt) >>> 0
  const networkInt = (ipInt & maskInt) >>> 0
  const broadcastInt = (networkInt | wildcardInt) >>> 0
  const totalAddresses = 2 ** (32 - cidr)

  let usableHosts: number
  let firstHostInt: number
  let lastHostInt: number

  if (cidr === 32) {
    usableHosts = 1
    firstHostInt = networkInt
    lastHostInt = networkInt
  } else if (cidr === 31) {
    usableHosts = 2
    firstHostInt = networkInt
    lastHostInt = broadcastInt
  } else {
    usableHosts = Math.max(0, totalAddresses - 2)
    firstHostInt = (networkInt + 1) >>> 0
    lastHostInt = (broadcastInt - 1) >>> 0
  }

  const networkAddress = intToIpv4(networkInt)

  return {
    inputIp: intToIpv4(ipInt),
    cidr,
    cidrNotation: `${networkAddress}/${cidr}`,
    networkAddress,
    broadcastAddress: intToIpv4(broadcastInt),
    subnetMask: intToIpv4(maskInt),
    wildcardMask: intToIpv4(wildcardInt),
    firstHost: intToIpv4(firstHostInt),
    lastHost: intToIpv4(lastHostInt),
    totalAddresses,
    usableHosts,
    ipClass: getIpClass((ipInt >>> 24) & 255),
    scope: getIpScope(ipInt),
    binaryIp: intToBinaryIpv4(ipInt),
    binaryMask: intToBinaryIpv4(maskInt),
    binaryNetwork: intToBinaryIpv4(networkInt),
  }
}

export function isIpInSubnet(ipInput: string, subnetNetwork: string, cidr: number): boolean {
  const ipInt = parseIpv4(ipInput)
  const networkInt = parseIpv4(subnetNetwork)
  const maskInt = cidrToMask(cidr)
  return ((ipInt & maskInt) >>> 0) === ((networkInt & maskInt) >>> 0)
}
