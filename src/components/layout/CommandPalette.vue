<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getCategoryById, getToolBySlug, tools } from '@/registry'
import { searchTools } from '@/lib/toolSearch'
import { useToolsStore } from '@/stores/tools'
import type { RegisteredTool } from '@/types/tool'

interface PaletteGroup {
  label: string
  items: RegisteredTool[]
}

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const router = useRouter()
const toolsStore = useToolsStore()

const listboxId = useId()
const inputRef = ref<HTMLInputElement | null>(null)
const optionRefs = new Map<string, HTMLButtonElement>()
const query = ref('')
const activeIndex = ref(0)

let previousFocus: HTMLElement | null = null
let restoreFocusOnClose = true

const trimmedQuery = computed(() => query.value.trim())

const groups = computed<PaletteGroup[]>(() => {
  if (trimmedQuery.value) {
    const matches = searchTools(tools, trimmedQuery.value, {
      getCategoryName: (id) => getCategoryById(id)?.name,
    })
    return matches.length > 0 ? [{ label: `Results (${matches.length})`, items: matches }] : []
  }

  const seen = new Set<string>()
  const result: PaletteGroup[] = []

  const recentItems = toolsStore.recent
    .map((slug) => getToolBySlug(slug))
    .filter((tool): tool is RegisteredTool => tool !== undefined)
    .slice(0, 4)

  if (recentItems.length > 0) {
    for (const tool of recentItems) seen.add(tool.slug)
    result.push({ label: 'Recently used', items: recentItems })
  }

  const favoriteItems = toolsStore.favorites
    .map((slug) => getToolBySlug(slug))
    .filter((tool): tool is RegisteredTool => tool !== undefined && !seen.has(tool.slug))
    .slice(0, 4)

  if (favoriteItems.length > 0) {
    for (const tool of favoriteItems) seen.add(tool.slug)
    result.push({ label: 'Favorites', items: favoriteItems })
  }

  const remainingSlots = Math.max(0, 8 - seen.size)
  if (remainingSlots > 0) {
    const suggested = tools.filter((tool) => !seen.has(tool.slug)).slice(0, remainingSlots)
    if (suggested.length > 0) {
      result.push({
        label: result.length === 0 ? 'Tools' : 'More tools',
        items: suggested,
      })
    }
  }

  return result
})

const flatItems = computed<RegisteredTool[]>(() => groups.value.flatMap((group) => group.items))

const itemIndexMap = computed<Map<string, number>>(() => {
  const map = new Map<string, number>()
  flatItems.value.forEach((tool, index) => {
    map.set(tool.slug, index)
  })
  return map
})

const activeTool = computed<RegisteredTool | undefined>(() => flatItems.value[activeIndex.value])

function getOptionId(slug: string): string {
  return `${listboxId}-option-${slug}`
}

function setOptionRef(slug: string, el: unknown): void {
  if (el instanceof HTMLButtonElement) {
    optionRefs.set(slug, el)
  } else {
    optionRefs.delete(slug)
  }
}

function scrollActiveIntoView(): void {
  const tool = activeTool.value
  if (!tool) return
  optionRefs.get(tool.slug)?.scrollIntoView({ block: 'nearest' })
}

function closePalette(shouldRestoreFocus = true): void {
  restoreFocusOnClose = shouldRestoreFocus
  emit('close')
}

function selectTool(tool: RegisteredTool): void {
  toolsStore.clearSearch()
  closePalette(false)
  void router.push(`/${tool.slug}`)
}

function viewAllOnHome(): void {
  const currentQuery = trimmedQuery.value
  toolsStore.searchQuery = currentQuery
  closePalette(false)
  void router.push({ name: 'home' })
}

function moveActive(delta: number): void {
  const total = flatItems.value.length
  if (total === 0) return
  activeIndex.value = (activeIndex.value + delta + total) % total
  void nextTick(scrollActiveIntoView)
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    closePalette(true)
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    moveActive(1)
    return
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()
    moveActive(-1)
    return
  }

  if (event.key === 'Home') {
    if (flatItems.value.length > 0) {
      event.preventDefault()
      activeIndex.value = 0
      void nextTick(scrollActiveIntoView)
    }
    return
  }

  if (event.key === 'End') {
    if (flatItems.value.length > 0) {
      event.preventDefault()
      activeIndex.value = flatItems.value.length - 1
      void nextTick(scrollActiveIntoView)
    }
    return
  }

  if (event.key === 'Enter') {
    const selected = activeTool.value
    if (selected) {
      event.preventDefault()
      selectTool(selected)
    }
  }
}

watch(trimmedQuery, () => {
  activeIndex.value = 0
})

watch(
  () => flatItems.value.length,
  (length) => {
    if (length === 0) {
      activeIndex.value = 0
    } else if (activeIndex.value >= length) {
      activeIndex.value = length - 1
    }
  },
)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
      restoreFocusOnClose = true
      query.value = toolsStore.searchQuery
      activeIndex.value = 0
      document.body.style.overflow = 'hidden'
      void nextTick(() => {
        inputRef.value?.focus()
        if (query.value) {
          inputRef.value?.select()
        }
      })
    } else {
      document.body.style.overflow = ''
      if (restoreFocusOnClose) {
        previousFocus?.focus()
      }
      previousFocus = null
    }
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-start justify-center bg-stone-950/50 px-4 pt-[10vh] pb-6 backdrop-blur-[2px] sm:pt-[14vh]"
      @click.self="closePalette(true)"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick tool search"
        class="flex max-h-[75vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-stone-300 bg-white dark:border-stone-700 dark:bg-stone-900"
        @keydown="handleKeydown"
      >
        <div
          class="flex items-center gap-3 border-b border-stone-300/80 px-4 py-3 dark:border-stone-800"
        >
          <i
            class="bi bi-search shrink-0 text-base leading-none text-stone-400"
            aria-hidden="true"
          />
          <input
            ref="inputRef"
            v-model="query"
            type="text"
            role="combobox"
            aria-autocomplete="list"
            :aria-expanded="flatItems.length > 0"
            :aria-controls="listboxId"
            :aria-activedescendant="activeTool ? getOptionId(activeTool.slug) : undefined"
            placeholder="Search tools by name, tag, or category..."
            class="w-full bg-transparent text-sm text-stone-950 placeholder:text-stone-400 focus:outline-none dark:text-white dark:placeholder:text-stone-500"
          />
          <button
            v-if="query"
            type="button"
            aria-label="Clear search"
            class="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-xs text-stone-400 hover:bg-stone-100 hover:text-stone-800 focus-visible:outline-2 focus-visible:outline-accent-500 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            @click="query = ''"
          >
            <i class="bi bi-x-lg leading-none" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Close search"
            class="hidden shrink-0 rounded-md border border-stone-300 px-1.5 py-0.5 font-mono text-[11px] text-stone-500 hover:border-stone-500 hover:text-stone-800 focus-visible:outline-2 focus-visible:outline-accent-500 sm:inline-flex dark:border-stone-700 dark:text-stone-400 dark:hover:border-stone-500 dark:hover:text-stone-200"
            @click="closePalette(true)"
          >
            ESC
          </button>
        </div>

        <div
          :id="listboxId"
          role="listbox"
          aria-label="Matching tools"
          class="flex-1 overflow-y-auto p-2"
        >
          <template v-if="groups.length > 0">
            <div v-for="group in groups" :key="group.label" class="mb-2 last:mb-0">
              <p
                class="px-2.5 py-1.5 font-mono text-[11px] font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400"
              >
                {{ group.label }}
              </p>
              <div class="flex flex-col gap-0.5">
                <button
                  v-for="tool in group.items"
                  :id="getOptionId(tool.slug)"
                  :key="tool.slug"
                  :ref="(el) => setOptionRef(tool.slug, el)"
                  type="button"
                  role="option"
                  :aria-selected="activeTool?.slug === tool.slug"
                  :class="[
                    'flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors focus:outline-none',
                    activeTool?.slug === tool.slug
                      ? 'bg-accent-50 text-stone-950 dark:bg-accent-950/60 dark:text-white'
                      : 'text-stone-800 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800/80',
                  ]"
                  @mouseenter="activeIndex = itemIndexMap.get(tool.slug) ?? 0"
                  @click="selectTool(tool)"
                >
                  <span
                    :class="[
                      'flex size-8 shrink-0 items-center justify-center rounded-md text-sm',
                      activeTool?.slug === tool.slug
                        ? 'bg-accent-600 text-white dark:bg-accent-500 dark:text-stone-950'
                        : 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
                    ]"
                    aria-hidden="true"
                  >
                    <i :class="['bi', tool.icon, 'leading-none']" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2">
                      <span class="truncate text-sm font-semibold">{{ tool.name }}</span>
                      <i
                        v-if="toolsStore.isFavorite(tool.slug)"
                        class="bi bi-star-fill shrink-0 text-[11px] leading-none text-accent-600 dark:text-accent-400"
                        aria-hidden="true"
                      />
                    </div>
                    <p class="truncate text-xs text-stone-500 dark:text-stone-400">
                      {{ tool.description }}
                    </p>
                  </div>
                  <span
                    class="hidden shrink-0 font-mono text-[11px] text-stone-400 sm:inline dark:text-stone-500"
                  >
                    {{ getCategoryById(tool.category)?.name ?? tool.category }}
                  </span>
                </button>
              </div>
            </div>
          </template>

          <div v-else class="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <i class="bi bi-search text-xl leading-none text-stone-400" aria-hidden="true" />
            <p class="text-sm text-stone-600 dark:text-stone-400">
              No tools match &ldquo;{{ trimmedQuery }}&rdquo;.
            </p>
          </div>
        </div>

        <div
          class="flex flex-wrap items-center justify-between gap-2 border-t border-stone-300/80 bg-stone-50 px-4 py-2.5 text-xs text-stone-500 dark:border-stone-800 dark:bg-stone-950/60 dark:text-stone-400"
        >
          <div class="flex items-center gap-3 font-mono text-[11px]">
            <span class="inline-flex items-center gap-1">
              <kbd
                class="rounded border border-stone-300 bg-white px-1 py-0.5 text-[10px] dark:border-stone-700 dark:bg-stone-900"
              >
                &uarr;&darr;
              </kbd>
              Navigate
            </span>
            <span class="inline-flex items-center gap-1">
              <kbd
                class="rounded border border-stone-300 bg-white px-1 py-0.5 text-[10px] dark:border-stone-700 dark:bg-stone-900"
              >
                &crarr;
              </kbd>
              Open
            </span>
          </div>

          <button
            v-if="trimmedQuery && flatItems.length > 0"
            type="button"
            class="rounded-sm font-medium text-accent-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-accent-400"
            @click="viewAllOnHome"
          >
            View all on Home
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
