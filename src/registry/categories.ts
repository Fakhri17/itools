import type { CategoryId, CategoryMeta } from '@/types/tool'

export const categories: readonly CategoryMeta[] = [
  {
    id: 'network',
    name: 'Network',
    description: 'Check IP addresses and network info.',
    icon: 'bi-globe2',
  },
  {
    id: 'developer',
    name: 'Developer',
    description: 'Everyday helpers for coding.',
    icon: 'bi-code-slash',
  },
  {
    id: 'text',
    name: 'Text',
    description: 'Count, compare, and clean up text.',
    icon: 'bi-file-text',
  },
  {
    id: 'security',
    name: 'Security',
    description: 'Hashes, passwords, and encryption.',
    icon: 'bi-shield-lock',
  },
  {
    id: 'converter',
    name: 'Converters',
    description: 'Convert units, formats, and encodings.',
    icon: 'bi-arrow-left-right',
  },
  {
    id: 'image',
    name: 'Image',
    description: 'Compress, resize, and convert images.',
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
