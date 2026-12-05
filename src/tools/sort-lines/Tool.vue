<script setup lang="ts">
import { onBeforeUnmount, reactive, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import { debounce } from '@/lib/debounce'
import {
  processLines,
  type LineSortMode,
  type LineToolOptions,
  type LineToolResult,
  type LineToolTask,
} from '@/lib/lineTools'
import { createWorkerClient, isAbortError } from '@/lib/workerClient'
import meta from './meta'

const WORKER_THRESHOLD_CHARS = 200_000
const LARGE_INPUT_DELAY_MS = 250

const SORT_MODES: readonly { value: LineSortMode; label: string }[] = [
  { value: 'none', label: "Don't sort" },
  { value: 'asc', label: 'A → Z' },
  { value: 'desc', label: 'Z → A' },
  { value: 'length-asc', label: 'Shortest first' },
  { value: 'length-desc', label: 'Longest first' },
  { value: 'reverse', label: 'Reverse order' },
]

const CHECKBOXES: readonly { key: Exclude<keyof LineToolOptions, 'sort'>; label: string }[] = [
  { key: 'dedupe', label: 'Remove duplicates' },
  { key: 'removeEmpty', label: 'Remove empty lines' },
  { key: 'trim', label: 'Trim leading/trailing spaces' },
  { key: 'caseSensitive', label: 'Case sensitive' },
  { key: 'naturalSort', label: 'Natural number order (2 < 10)' },
]

const sortId = useId()
const checkboxIdPrefix = useId()

const input = ref('')
const options = reactive<LineToolOptions>({
  sort: 'asc',
  dedupe: true,
  caseSensitive: false,
  naturalSort: true,
  trim: true,
  removeEmpty: true,
})
const result = ref<LineToolResult | null>(null)
const processing = ref(false)
const error = ref('')

const linesWorker = createWorkerClient<LineToolTask, LineToolResult>(
  () => new Worker(new URL('./lines.worker.ts', import.meta.url), { type: 'module' }),
)

let requestCounter = 0

function createTask(): LineToolTask {
  return { input: input.value, options: { ...options } }
}

async function runInWorker(): Promise<void> {
  const token = ++requestCounter
  linesWorker.cancel()
  processing.value = true
  try {
    const value = await linesWorker.run(createTask())
    if (token !== requestCounter) return
    result.value = value
    error.value = ''
  } catch (err: unknown) {
    if (isAbortError(err) || token !== requestCounter) return
    error.value = err instanceof Error ? err.message : 'Failed to process text.'
  } finally {
    if (token === requestCounter) processing.value = false
  }
}

const scheduleWorker = debounce(() => void runInWorker(), LARGE_INPUT_DELAY_MS)

watch(
  [input, options],
  () => {
    if (input.value.length >= WORKER_THRESHOLD_CHARS) {
      scheduleWorker()
      return
    }
    scheduleWorker.cancel()
    requestCounter += 1
    linesWorker.cancel()
    processing.value = false
    error.value = ''
    result.value = processLines(createTask())
  },
  { deep: true, immediate: true },
)

onBeforeUnmount(() => {
  scheduleWorker.cancel()
  linesWorker.dispose()
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div class="flex flex-col gap-1.5">
          <label :for="sortId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">Sort</label>
          <select
            :id="sortId"
            v-model="options.sort"
            class="h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          >
            <option v-for="mode in SORT_MODES" :key="mode.value" :value="mode.value">{{ mode.label }}</option>
          </select>
        </div>

        <div class="flex flex-wrap items-center gap-x-5 gap-y-2 pb-2">
          <div v-for="item in CHECKBOXES" :key="item.key" class="flex items-center gap-2">
            <input
              :id="`${checkboxIdPrefix}-${item.key}`"
              v-model="options[item.key]"
              type="checkbox"
              class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            />
            <label :for="`${checkboxIdPrefix}-${item.key}`" class="text-sm text-stone-700 dark:text-stone-200">
              {{ item.label }}
            </label>
          </div>
        </div>
      </div>

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodeArea
          v-model="input"
          label="Text"
          placeholder="Paste a list here, one item per line"
          :rows="14"
          :show-copy="false"
          allow-upload
        />
        <CodeArea
          :model-value="result?.output ?? ''"
          label="Output"
          placeholder="Output appears here"
          :rows="14"
          readonly
          download-filename="sorted-lines.txt"
        />
      </div>

      <p class="font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400" aria-live="polite">
        <template v-if="processing">Processing…</template>
        <template v-else-if="result && result.inputLines > 0">
          {{ result.inputLines.toLocaleString('en-US') }} {{ result.inputLines === 1 ? 'line' : 'lines' }} →
          {{ result.outputLines.toLocaleString('en-US') }} {{ result.outputLines === 1 ? 'line' : 'lines' }}
          <template v-if="result.duplicatesRemoved">
            · {{ result.duplicatesRemoved.toLocaleString('en-US') }} {{ result.duplicatesRemoved === 1 ? 'duplicate' : 'duplicates' }} removed
          </template>
          <template v-if="result.emptyRemoved">
            · {{ result.emptyRemoved.toLocaleString('en-US') }} empty {{ result.emptyRemoved === 1 ? 'line' : 'lines' }} removed
          </template>
        </template>
      </p>
    </div>
  </ToolLayout>
</template>
