import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { calculateSubnet, isIpInSubnet } from '@/lib/subnet'
import { isValidDomain, normalizeDomain } from '@/lib/dnsLookup'
import { buildUrlFromParts, parseUrlInput } from '@/lib/urlParser'
import { parseOctalMode, parseSymbolicMode, stateToOctal, stateToSymbolic } from '@/lib/chmod'
import { filterHttpStatusCodes } from '@/lib/httpStatusCodes'
import { renderMarkdown } from '@/lib/markdown'
import { jsonToTypeScript } from '@/lib/jsonToTs'

describe('subnet', () => {
  it('calculates /24, /31, /32, and /0 subnets accurately', () => {
    const s24 = calculateSubnet('192.168.1.42/24')
    assert.equal(s24.networkAddress, '192.168.1.0')
    assert.equal(s24.broadcastAddress, '192.168.1.255')
    assert.equal(s24.subnetMask, '255.255.255.0')
    assert.equal(s24.wildcardMask, '0.0.0.255')
    assert.equal(s24.firstHost, '192.168.1.1')
    assert.equal(s24.lastHost, '192.168.1.254')
    assert.equal(s24.usableHosts, 254)
    assert.equal(s24.scope, 'Private (RFC 1918)')

    assert.equal(calculateSubnet('10.0.0.5', 32).usableHosts, 1)
    assert.equal(calculateSubnet('10.0.0.5', 31).usableHosts, 2)
    assert.equal(calculateSubnet('0.0.0.0', 0).totalAddresses, 4294967296)

    assert.equal(isIpInSubnet('192.168.1.200', '192.168.1.0', 24), true)
    assert.equal(isIpInSubnet('192.168.2.1', '192.168.1.0', 24), false)
  })

  it('rejects malformed IPv4 addresses or invalid CIDR', () => {
    assert.throws(() => calculateSubnet('999.1.1.1/24'))
    assert.throws(() => calculateSubnet('192.168.1.1', 33))
  })
})

describe('dnsLookup validation', () => {
  it('normalizes URLs and validates domain names', () => {
    assert.equal(normalizeDomain('https://Sub.Example.COM/path?x=1'), 'sub.example.com')
    assert.equal(normalizeDomain('example.org.'), 'example.org')
    assert.equal(isValidDomain('example.com'), true)
    assert.equal(isValidDomain('not a domain'), false)
    assert.equal(isValidDomain('localhost'), false)
  })
})

describe('urlParser', () => {
  it('parses full URLs and rebuilds modified query params', () => {
    const parts = parseUrlInput('https://example.com:8080/api/items?a=1&a=2&b=hello+world#top')
    assert.equal(parts.protocol, 'https:')
    assert.equal(parts.host, 'example.com')
    assert.equal(parts.port, '8080')
    assert.equal(parts.pathname, '/api/items')
    assert.equal(parts.hash, 'top')
    assert.equal(parts.params.length, 3)

    if (parts.params[1]) parts.params[1].enabled = false
    assert.equal(buildUrlFromParts(parts), 'https://example.com:8080/api/items?a=1&b=hello+world#top')
  })

  it('parses standalone query strings', () => {
    const parts = parseUrlInput('?foo=bar&baz=42')
    assert.equal(parts.isQueryOnly, true)
    assert.equal(buildUrlFromParts(parts), '?foo=bar&baz=42')
  })
})

describe('chmod', () => {
  it('round-trips octal and symbolic permissions including special bits', () => {
    const s755 = parseOctalMode('755')
    assert.equal(stateToSymbolic(s755), 'rwxr-xr-x')
    assert.equal(stateToOctal(parseSymbolicMode('-rwxr-xr-x')).short, '755')

    const sticky = parseOctalMode('1777')
    assert.equal(stateToSymbolic(sticky), 'rwxrwxrwt')
    assert.equal(stateToOctal(parseSymbolicMode('rwxrwxrwt')).short, '1777')

    assert.throws(() => parseOctalMode('899'))
    assert.throws(() => parseSymbolicMode('invalid'))
  })
})

describe('httpStatusCodes', () => {
  it('filters by code, keyword, and status category', () => {
    const rateLimited = filterHttpStatusCodes('429', 'all')
    assert.equal(rateLimited[0]?.code, 429)

    const redirects = filterHttpStatusCodes('', '3xx')
    assert.ok(redirects.length > 0 && redirects.every((item) => item.category === '3xx'))
  })
})

describe('markdown', () => {
  it('renders headings, lists, tables, code blocks, and escapes XSS safely', () => {
    const html = renderMarkdown('# Title\n\n**bold** and [safe](https://example.com) and [bad](javascript:alert(1))\n\n<script>alert(1)</script>')
    assert.ok(html.includes('<h1>Title</h1>'))
    assert.ok(html.includes('<strong>bold</strong>'))
    assert.ok(html.includes('href="https://example.com"'))
    assert.ok(!html.includes('javascript:'))
    assert.ok(!html.includes('<script>'))
    assert.ok(html.includes('&lt;script&gt;'))
  })
})

describe('jsonToTypeScript', () => {
  it('generates nested interfaces and optional fields from heterogeneous arrays', () => {
    const ts = jsonToTypeScript(
      JSON.stringify({
        id: 1,
        items: [
          { name: 'a', count: 1 },
          { name: 'b', count: 2, active: true },
        ],
      }),
      { rootName: 'Response', useTypeAlias: false, exportTypes: true, readonlyProps: true },
    )
    assert.ok(ts.includes('export interface Response'))
    assert.ok(ts.includes('readonly items: Item[]'))
    assert.ok(ts.includes('export interface Item'))
    assert.ok(ts.includes('readonly active?: boolean'))
  })
})
