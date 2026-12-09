import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'exif-viewer',
  name: 'EXIF Viewer & Stripper',
  description: 'Inspect camera EXIF and GPS metadata in photos, and strip it cleanly before sharing.',
  category: 'image',
  tags: ['exif', 'metadata', 'gps', 'privacy', 'jpeg', 'photo', 'strip', 'image'],
  icon: 'bi-camera',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
