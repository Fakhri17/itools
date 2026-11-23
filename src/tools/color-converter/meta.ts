import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'color-converter',
  name: 'Color Converter',
  description: 'Konversi warna antara HEX, RGB, HSL, dan OKLCH, lalu cek kontrasnya sesuai standar WCAG.',
  category: 'developer',
  tags: ['color', 'warna', 'hex', 'rgb', 'hsl', 'oklch', 'contrast', 'kontras', 'wcag', 'css', 'picker'],
  icon: 'bi-palette',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
