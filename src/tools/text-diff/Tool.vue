<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import { debounce } from '@/lib/debounce'
import type { DiffMode, DiffRequest, DiffResult, EditType } from '@/lib/textDiff'
import { createWorkerClient, isAbortError } from '@/lib/workerClient'
import meta from './meta'

const RUN_DELAY_MS = 300
const MAX_RENDERED_ITEMS = 5000

const MODES: readonly { value: DiffMode; label: string }[] = [
  { value: 'line', label: 'By line' },
  { value: 'word', label: 'By word' },
]

const ROW_CLASS: Record<EditType, string> = {
  equal: 'text-stone-700 dark:text-stone-300',
  insert: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200',
  delete: 'bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200',
}

const SEGMENT_CLASS: Record<EditType, string> = {
  equal: '',
  insert: 'rounded-sm bg-emerald-100 text-emerald-900 no-underline dark:bg-emerald-900/60 dark:text-emerald-100',
  delete: 'rounded-sm bg-rose-100 text-rose-900 line-through dark:bg-rose-900/60 dark:text-rose-100',
}

const MARKER: Record<EditType, string> = { equal: ' ', insert: '+', delete: '−' }

const ignoreCaseId = useId()
const ignoreWhitespaceId = useId()

const original = ref('')
const modified = ref('')
const mode = ref<DiffMode>('line')
const ignoreCase = ref(false)
const ignoreWhitespace = ref(false)

const result = ref<DiffResult | null>(null)
const processing = ref(false)
const error = ref('')

const diffWorker = createWorkerClient<DiffRequest, DiffResult>(
  () => new Worker(new URL('./diff.worker.ts', import.meta.url), { type: 'module' }),
)

let requestCounter = 0

async function runDiff(): Promise<void> {
  const token = ++requestCounter
  diffWorker.cancel()
  error.value = ''

  if (!original.value && !modified.value) {
    result.value = null
    processing.value = false
    return
  }

  processing.value = true
  try {
    const response = await diffWorker.run({
      original: original.value,
      modified: modified.value,
      options: { mode: mode.value, ignoreCase: ignoreCase.value, ignoreWhitespace: ignoreWhitespace.value },
    })
    if (token === requestCounter) result.value = response
  } catch (err: unknown) {
    if (isAbortError(err) || token !== requestCounter) return
    result.value = null
    error.value = err instanceof Error ? err.message : 'Failed to compare the texts.'
  } finally {
    if (token === requestCounter) processing.value = false
  }
}

const scheduleDiff = debounce(() => void runDiff(), RUN_DELAY_MS)

watch([original, modified, mode, ignoreCase, ignoreWhitespace], () => scheduleDiff())

onBeforeUnmount(() => {
  scheduleDiff.cancel()
  diffWorker.dispose()
})

function swap(): void {
  const previous = original.value
  original.value = modified.value
  modified.value = previous
}

const unit = computed(() => (result.value?.mode === 'word' ? 'words' : 'lines'))
const identical = computed(() => result.value !== null && result.value.added === 0 && result.value.removed === 0)

const lineRows = computed(() =>
  result.value?.mode === 'line' ? result.value.rows.slice(0, MAX_RENDERED_ITEMS) : [],
)
const wordSegments = computed(() =>
  result.value?.mode === 'word' ? result.value.segments.slice(0, MAX_RENDERED_ITEMS) : [],
)
const truncated = computed(() => {
  const current = result.value
  if (!current) return false
  return (current.mode === 'line' ? current.rows.length : current.segments.length) > MAX_RENDERED_ITEMS
})

function formatNumber(value: number): string {
  return value.toLocaleString('en-US')
}
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div
          role="group"
          aria-label="Comparison mode"
          class="inline-flex rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            v-for="option in MODES"
            :key="option.value"
            type="button"
            :aria-pressed="mode === option.value"
            :class="[
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              mode === option.value
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="mode = option.value"
          >
            {{ option.label }}
          </button>
        </div>

        <div class="flex items-center gap-2">
          <input :id="ignoreCaseId" v-model="ignoreCase" type="checkbox" class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500" />
          <label :for="ignoreCaseId" class="text-sm text-stone-700 dark:text-stone-200">Ignore case</label>
        </div>
        <div class="flex items-center gap-2">
          <input :id="ignoreWhitespaceId" v-model="ignoreWhitespace" type="checkbox" class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500" />
          <label :for="ignoreWhitespaceId" class="text-sm text-stone-700 dark:text-stone-200">Ignore whitespace differences</label>
        </div>

        <button
          type="button"
          :disabled="!original && !modified"
          class="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          @click="swap"
        >
          <i class="bi bi-arrow-left-right leading-none" aria-hidden="true" />
          Swap
        </button>
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodeArea v-model="original" label="Original text" placeholder="Paste text or drop a file here..." :rows="10" :show-copy="false" allow-upload />
        <CodeArea v-model="modified" label="New text" placeholder="Paste text or drop a file here..." :rows="10" :show-copy="false" allow-upload />
      </div>

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <section v-if="result" class="flex flex-col gap-3 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Differences
          </h2>
          <p class="flex gap-3 font-mono text-sm tabular-nums" aria-live="polite">
            <span class="text-emerald-700 dark:text-emerald-400">+{{ formatNumber(result.added) }} {{ unit }}</span>
            <span class="text-rose-700 dark:text-rose-400">−{{ formatNumber(result.removed) }} {{ unit }}</span>
          </p>
          <span v-if="processing" class="text-xs text-stone-500 dark:text-stone-400">Updating...</span>
        </div>

        <p
          v-if="identical"
          class="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          Both texts are identical{{ ignoreCase || ignoreWhitespace ? ' with the selected settings' : '' }}.
        </p>

        <p
          v-if="result.simplified || truncated"
          class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
        >
          <template v-if="result.simplified">
            The texts differ too much, so part of the comparison was simplified into removed and added blocks.
          </template>
          <template v-if="truncated">
            Only the first {{ formatNumber(MAX_RENDERED_ITEMS) }} parts are shown.
          </template>
        </p>

        <div
          v-if="!identical && result.mode === 'line'"
          class="max-h-[32rem] overflow-auto rounded-md border border-stone-300/80 font-mono text-[13px] leading-relaxed dark:border-stone-800"
        >
          <table class="w-full border-collapse">
            <caption class="sr-only">Line-by-line differences</caption>
            <thead class="sr-only">
              <tr>
                <th scope="col">Old line</th>
                <th scope="col">New line</th>
                <th scope="col">Type</th>
                <th scope="col">Content</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in lineRows" :key="index" :class="ROW_CLASS[row.type]">
                <td class="w-px border-r border-stone-200 px-2 text-right whitespace-nowrap text-stone-400 select-none dark:border-stone-800 dark:text-stone-500">
                  {{ row.oldNumber ?? '' }}
                </td>
                <td class="w-px border-r border-stone-200 px-2 text-right whitespace-nowrap text-stone-400 select-none dark:border-stone-800 dark:text-stone-500">
                  {{ row.newNumber ?? '' }}
                </td>
                <td class="w-px px-2 select-none">
                  <span aria-hidden="true">{{ MARKER[row.type] }}</span>
                  <span class="sr-only">{{ row.type === 'insert' ? 'Added' : row.type === 'delete' ? 'Removed' : 'Unchanged' }}</span>
                </td>
                <td class="pr-3 break-all whitespace-pre-wrap">{{ row.text || ' ' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div
          v-if="!identical && result.mode === 'word'"
          class="max-h-[32rem] overflow-auto rounded-md border border-stone-300/80 p-3.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap text-stone-800 dark:border-stone-800 dark:text-stone-200"
        >
          <template v-for="(segment, index) in wordSegments" :key="index">
            <ins v-if="segment.type === 'insert'" :class="SEGMENT_CLASS.insert">{{ segment.text }}</ins>
            <del v-else-if="segment.type === 'delete'" :class="SEGMENT_CLASS.delete">{{ segment.text }}</del>
            <span v-else>{{ segment.text }}</span>
          </template>
        </div>
      </section>

      <p v-else-if="processing" class="text-sm text-stone-500 dark:text-stone-400" aria-live="polite">
        Comparing texts...
      </p>
    </div>
  </ToolLayout>
</template>
