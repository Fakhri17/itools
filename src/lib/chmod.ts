export interface RolePermissions {
  read: boolean
  write: boolean
  execute: boolean
}

export interface ChmodState {
  owner: RolePermissions
  group: RolePermissions
  other: RolePermissions
  setuid: boolean
  setgid: boolean
  sticky: boolean
}

export interface ChmodPreset {
  octal: string
  label: string
  description: string
}

export const CHMOD_PRESETS: readonly ChmodPreset[] = [
  { octal: '644', label: '644', description: 'Standard files (rw-r--r--)' },
  { octal: '755', label: '755', description: 'Directories & scripts (rwxr-xr-x)' },
  { octal: '600', label: '600', description: 'Private keys / secrets (rw-------)' },
  { octal: '700', label: '700', description: 'Private directory (rwx------)' },
  { octal: '664', label: '664', description: 'Group-writable files (rw-rw-r--)' },
  { octal: '775', label: '775', description: 'Group-writable dirs (rwxrwxr-x)' },
  { octal: '400', label: '400', description: 'Read-only key (r--------)' },
  { octal: '1777', label: '1777', description: 'Shared /tmp sticky (rwxrwxrwt)' },
]

function roleToDigit(role: RolePermissions): number {
  return (role.read ? 4 : 0) + (role.write ? 2 : 0) + (role.execute ? 1 : 0)
}

function digitToRole(digit: number): RolePermissions {
  return {
    read: (digit & 4) !== 0,
    write: (digit & 2) !== 0,
    execute: (digit & 1) !== 0,
  }
}

export function stateToOctal(state: ChmodState): { short: string; full: string } {
  const special = (state.setuid ? 4 : 0) + (state.setgid ? 2 : 0) + (state.sticky ? 1 : 0)
  const base = `${roleToDigit(state.owner)}${roleToDigit(state.group)}${roleToDigit(state.other)}`
  return {
    short: special > 0 ? `${special}${base}` : base,
    full: `${special}${base}`,
  }
}

export function stateToSymbolic(state: ChmodState): string {
  const ownerExec = state.setuid ? (state.owner.execute ? 's' : 'S') : state.owner.execute ? 'x' : '-'
  const groupExec = state.setgid ? (state.group.execute ? 's' : 'S') : state.group.execute ? 'x' : '-'
  const otherExec = state.sticky ? (state.other.execute ? 't' : 'T') : state.other.execute ? 'x' : '-'

  return (
    (state.owner.read ? 'r' : '-') +
    (state.owner.write ? 'w' : '-') +
    ownerExec +
    (state.group.read ? 'r' : '-') +
    (state.group.write ? 'w' : '-') +
    groupExec +
    (state.other.read ? 'r' : '-') +
    (state.other.write ? 'w' : '-') +
    otherExec
  )
}

export function parseOctalMode(input: string): ChmodState {
  const cleaned = input.trim()
  if (!/^[0-7]{3,4}$/.test(cleaned)) {
    throw new Error('Enter 3 or 4 octal digits (0–7), for example 755 or 0644.')
  }

  const padded = cleaned.padStart(4, '0')
  const special = Number(padded[0])
  const owner = Number(padded[1])
  const group = Number(padded[2])
  const other = Number(padded[3])

  return {
    setuid: (special & 4) !== 0,
    setgid: (special & 2) !== 0,
    sticky: (special & 1) !== 0,
    owner: digitToRole(owner),
    group: digitToRole(group),
    other: digitToRole(other),
  }
}

export function parseSymbolicMode(input: string): ChmodState {
  let cleaned = input.trim()
  if (cleaned.length === 10 && /^[dlcbps-]/.test(cleaned)) {
    cleaned = cleaned.slice(1)
  }
  if (!/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(cleaned)) {
    throw new Error('Enter a 9-character symbolic mode like rwxr-xr-x or -rw-r--r--.')
  }

  const c = cleaned
  return {
    owner: { read: c[0] === 'r', write: c[1] === 'w', execute: c[2] === 'x' || c[2] === 's' },
    group: { read: c[3] === 'r', write: c[4] === 'w', execute: c[5] === 'x' || c[5] === 's' },
    other: { read: c[6] === 'r', write: c[7] === 'w', execute: c[8] === 'x' || c[8] === 't' },
    setuid: c[2] === 's' || c[2] === 'S',
    setgid: c[5] === 's' || c[5] === 'S',
    sticky: c[8] === 't' || c[8] === 'T',
  }
}
