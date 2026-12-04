import type { CategoryId, CategoryMeta } from '@/types/tool'

export const categories: readonly CategoryMeta[] = [
  {
    id: 'network',
    name: 'Network',
    description: 'Tools for checking IP addresses, connections, and network info.',
    icon: 'bi-globe2',
  },
  {
    id: 'developer',
    name: 'Developer',
    description: 'Programming helpers, data formatters, and ID generators.',
    icon: 'bi-code-slash',
  },
  {
    id: 'text',
    name: 'Text',
    description: 'Tools for processing, formatting, and analyzing text.',
    icon: 'bi-file-text',
  },
  {
    id: 'security',
    name: 'Security',
    description: 'Hashing, password generators, and cryptography tools.',
    icon: 'bi-shield-lock',
  },
  {
    id: 'converter',
    name: 'Converters',
    description: 'Instant encoding, unit, and data format conversions.',
    icon: 'bi-arrow-left-right',
  },
  {
    id: 'image',
    name: 'Image',
    description: 'Tools for compressing, resizing, and converting images.',
    icon: 'bi-image',
  },
] as const

const categoryMap = new Map<string, CategoryMeta>(categories.map((cat) => [cat.id, cat]))

export function isValidCategory(id: string): id is CategoryId {
  return categoryMap.has(id)
}

export function getCategoryById(id: string): CategoryMeta | undefined {
  return categoryMap.get(id)
}
