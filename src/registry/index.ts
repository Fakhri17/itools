import type { Component } from 'vue'
import type { RegisteredTool, ToolMeta } from '@/types/tool'
import { categories, getCategoryById, isValidCategory } from './categories'

const metaModules = import.meta.glob<{ default: ToolMeta }>('../tools/*/meta.ts', {
  eager: true,
})

const componentModules = import.meta.glob<{ default: Component }>('../tools/*/Tool.vue')

const registeredTools: RegisteredTool[] = []

for (const [path, module] of Object.entries(metaModules)) {
  const match = path.match(/^\.\.\/tools\/([^/]+)\/meta\.ts$/)
  const folderName = match?.[1]
  const meta = module.default

  if (!folderName || !meta) {
    continue
  }

  if (import.meta.env.DEV) {
    if (meta.slug !== folderName) {
      console.warn(
        `[itools registry] Slug "${meta.slug}" tidak sesuai dengan nama folder "${folderName}" (${path}).`,
      )
    }
    if (!isValidCategory(meta.category)) {
      console.warn(
        `[itools registry] Kategori "${String(meta.category)}" pada tool "${meta.slug}" tidak dikenal.`,
      )
    }
  }

  const componentPath = path.replace(/\/meta\.ts$/, '/Tool.vue')
  const componentLoader = componentModules[componentPath]

  if (!componentLoader) {
    if (import.meta.env.DEV) {
      console.warn(
        `[itools registry] File Tool.vue tidak ditemukan untuk tool "${meta.slug}" di ${componentPath}.`,
      )
    }
    continue
  }

  registeredTools.push({
    ...meta,
    component: componentLoader,
  })
}

registeredTools.sort((a, b) => a.name.localeCompare(b.name, 'id'))

export const tools: readonly RegisteredTool[] = registeredTools

export { categories, getCategoryById, isValidCategory }

const toolMap = new Map<string, RegisteredTool>(tools.map((tool) => [tool.slug, tool]))

export function getToolBySlug(slug: string): RegisteredTool | undefined {
  return toolMap.get(slug)
}

export function getToolsByCategory(category: string): RegisteredTool[] {
  return tools.filter((tool) => tool.category === category)
}

export function getRelatedTools(slug: string, limit = 4): RegisteredTool[] {
  const current = getToolBySlug(slug)
  if (!current) {
    return []
  }

  const currentTags = new Set(current.tags.map((tag) => tag.toLowerCase()))

  return tools
    .filter((tool) => tool.slug !== slug)
    .map((tool) => {
      let score = tool.category === current.category ? 10 : 0
      for (const tag of tool.tags) {
        if (currentTags.has(tag.toLowerCase())) {
          score += 2
        }
      }
      return { tool, score }
    })
    .sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name, 'id'))
    .slice(0, limit)
    .map((entry) => entry.tool)
}
