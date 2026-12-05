import type { CategoryId, ToolMeta } from '@/types/tool'

export interface SearchToolsOptions {
  getCategoryName?: (category: CategoryId) => string | undefined
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[-_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function compactText(value: string): string {
  return value.replace(/\s+/g, '')
}

function scoreTool(
  tool: ToolMeta,
  normalizedQuery: string,
  compactQuery: string,
  tokens: string[],
  categoryName: string,
): number {
  const name = normalizeText(tool.name)
  const nameWords = name.split(' ')
  const nameCompact = compactText(name)
  const slug = normalizeText(tool.slug)
  const slugCompact = compactText(slug)
  const description = normalizeText(tool.description)
  const tags = tool.tags.map((tag) => normalizeText(tag))
  const compactTags = tags.map((tag) => compactText(tag))
  const category = normalizeText(`${tool.category} ${categoryName}`)

  let score = 0
  let matchedAllTokens = true

  for (const token of tokens) {
    let tokenScore = 0

    if (nameWords.some((word) => word.startsWith(token))) {
      tokenScore += 25
    } else if (name.includes(token)) {
      tokenScore += 16
    }

    if (tags.some((tag) => tag === token)) {
      tokenScore += 24
    } else if (tags.some((tag) => tag.startsWith(token))) {
      tokenScore += 15
    } else if (tags.some((tag) => tag.includes(token))) {
      tokenScore += 10
    }

    if (slug.includes(token)) {
      tokenScore += 8
    }

    if (category.includes(token)) {
      tokenScore += 8
    }

    if (description.includes(token)) {
      tokenScore += 4
    }

    if (tokenScore === 0) {
      matchedAllTokens = false
      break
    }

    score += tokenScore
  }

  const compactMatched =
    compactQuery.length > 0 &&
    (nameCompact.includes(compactQuery) ||
      slugCompact.includes(compactQuery) ||
      compactTags.some((tag) => tag.includes(compactQuery)))

  if (!matchedAllTokens && !compactMatched) {
    return 0
  }

  if (name === normalizedQuery) {
    score += 120
  } else if (name.startsWith(normalizedQuery)) {
    score += 70
  } else if (name.includes(normalizedQuery)) {
    score += 45
  } else if (nameCompact === compactQuery) {
    score += 90
  } else if (nameCompact.includes(compactQuery)) {
    score += 40
  } else if (slugCompact.includes(compactQuery)) {
    score += 30
  } else if (compactTags.some((tag) => tag.includes(compactQuery))) {
    score += 25
  }

  return score
}

export function searchTools<T extends ToolMeta>(
  tools: readonly T[],
  query: string,
  options: SearchToolsOptions = {},
): T[] {
  const normalizedQuery = normalizeText(query)
  if (!normalizedQuery) {
    return []
  }

  const tokens = normalizedQuery.split(' ').filter(Boolean)
  if (tokens.length === 0) {
    return []
  }

  const compactQuery = compactText(normalizedQuery)
  const scored: Array<{ tool: T; score: number }> = []

  for (const tool of tools) {
    const categoryName = options.getCategoryName?.(tool.category) ?? ''
    const score = scoreTool(tool, normalizedQuery, compactQuery, tokens, categoryName)
    if (score > 0) {
      scored.push({ tool, score })
    }
  }

  scored.sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name, 'en'))
  return scored.map((entry) => entry.tool)
}
