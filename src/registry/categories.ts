import type { CategoryId, CategoryMeta } from '@/types/tool'

export const categories: readonly CategoryMeta[] = [
  {
    id: 'network',
    name: 'Jaringan',
    description: 'Tools untuk memeriksa IP, koneksi, dan informasi jaringan.',
    icon: 'bi-globe2',
  },
  {
    id: 'developer',
    name: 'Developer',
    description: 'Tools bantu pemrograman, format data, dan generator ID.',
    icon: 'bi-code-slash',
  },
  {
    id: 'text',
    name: 'Teks',
    description: 'Tools untuk mengolah, memformat, dan menganalisis teks.',
    icon: 'bi-file-text',
  },
  {
    id: 'security',
    name: 'Keamanan',
    description: 'Tools hashing, generator kata sandi, dan keamanan kriptografi.',
    icon: 'bi-shield-lock',
  },
  {
    id: 'converter',
    name: 'Konverter',
    description: 'Tools konversi encoding dan format data secara instan.',
    icon: 'bi-arrow-left-right',
  },
  {
    id: 'image',
    name: 'Gambar',
    description: 'Tools untuk mengompres, mengubah ukuran, dan mengonversi gambar.',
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
