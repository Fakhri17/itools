import type { Component } from 'vue'

export type CategoryId = 'network' | 'developer' | 'text' | 'security' | 'converter' | 'image'

export interface CategoryMeta {
  id: CategoryId
  name: string
  description: string
  icon: string
}

export type ToolStatus = 'stable' | 'beta'

export interface ToolMeta {
  slug: string
  name: string
  description: string
  category: CategoryId
  tags: string[]
  icon: string
  offline: boolean
  externalApi: string | null
  status: ToolStatus
}

export interface RegisteredTool extends ToolMeta {
  component: () => Promise<{ default: Component }>
}
