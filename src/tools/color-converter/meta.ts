import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'color-converter',
  name: 'Color Converter',
  description: 'Convert colors between HEX, RGB, HSL, and OKLCH, and check their contrast against WCAG.',
  category: 'developer',
  tags: ['color', 'warna', 'hex', 'rgb', 'hsl', 'oklch', 'contrast', 'kontras', 'wcag', 'css', 'picker'],
  icon: 'bi-palette',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
