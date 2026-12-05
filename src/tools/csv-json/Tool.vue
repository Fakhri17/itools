<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import {
  runCsvTask,
  type CsvDelimiter,
  type CsvDelimiterOption,
  type CsvDirection,
  type CsvTask,
  type CsvTaskResult,
} from '@/lib/csv'
import { debounce } from '@/lib/debounce'
import { createWorkerClient, isAbortError } from '@/lib/workerClient'
import meta from './meta'

const WORKER_THRESHOLD_CHARS = 200_000
const RUN_DELAY_MS = 250

const DIRECTIONS: readonly { value: CsvDirection; label: string }[] = [
  { value: 'csv-to-json', label: 'CSV → JSON' },
  { value: 'json-to-csv', label: 'JSON → CSV' },
]

const DELIMITER_LABELS: Record<CsvDelimiterOption, string> = {
  auto: 'Auto-detect',
  ',': 'Comma (,)',
  ';': 'Semicolon (;)',
  '\t': 'Tab',
  '|': 'Pipe (|)',
}

const SAMPLES: Record<CsvDirection, string> = {
  'csv-to-json': 'name,city,age,active\nBudi Santoso,Bandung,29,true\n"Siti, S.Kom",Surabaya,34,false\n',
  'json-to-csv': JSON.stringify(
    [
      { name: 'Budi Santoso', city: 'Bandung', age: 29, active: true },
      { name: 'Siti, S.Kom', city: 'Surabaya', age: 34, active: false },
    ],
    null,
    2,
  ),
}

const delimiterId = useId()
const headerId = useId()
const inferId = useId()

const direction = ref<CsvDirection>('csv-to-json')
const delimiter = ref<CsvDelimiterOption>('auto')
const header = ref(true)
const inferTypes = ref(true)
const input = ref('')
const output = ref('')
const summary = ref<{ rows: number; columns: number; delimiter: CsvDelimiter } | null>(null)
const error = ref('')
const processing = ref(false)

const csvWorker = createWorkerClient<CsvTask, CsvTaskResult>(
  () => new Worker(new URL('./csv.worker.ts', import.meta.url), { type: 'module' }),
)

let requestCounter = 0

const delimiterOptions = computed<CsvDelimiterOption[]>(() =>
  direction.value === 'csv-to-json' ? ['auto', ',', ';', '\t', '|'] : [',', ';', '\t', '|'],
)

function buildTask(): CsvTask {
  if (direction.value === 'csv-to-json') {
    return {
      direction: 'csv-to-json',
      input: input.value,
      options: { delimiter: delimiter.value, header: header.value, inferTypes: inferTypes.value },
    }
  }
  return {
    direction: 'json-to-csv',
    input: input.value,
    options: { delimiter: delimiter.value === 'auto' ? ',' : delimiter.value },
  }
}

function applyResult(result: CsvTaskResult): void {
  if (result.ok) {
    output.value = result.output
    summary.value = { rows: result.rows, columns: result.columns, delimiter: result.delimiter }
    error.value = ''
  } else {
    output.value = ''
    summary.value = null
    error.value = result.error
  }
}

async function convert(): Promise<void> {
  const token = ++requestCounter
  csvWorker.cancel()

  if (!input.value.trim()) {
    output.value = ''
    summary.value = null
    error.value = ''
    processing.value = false
    return
  }

  const task = buildTask()
  if (task.input.length < WORKER_THRESHOLD_CHARS) {
    processing.value = false
    applyResult(runCsvTask(task))
    return
  }

  processing.value = true
  try {
    const result = await csvWorker.run(task)
    if (token === requestCounter) applyResult(result)
  } catch (err: unknown) {
    if (isAbortError(err) || token !== requestCounter) return
    applyResult({ ok: false, error: err instanceof Error ? err.message : 'Failed to convert data.' })
  } finally {
    if (token === requestCounter) processing.value = false
  }
}

const scheduleConvert = debounce(() => void convert(), RUN_DELAY_MS)

watch([input, delimiter, header, inferTypes], () => scheduleConvert())

watch(direction, (value) => {
  if (value === 'json-to-csv' && delimiter.value === 'auto') delimiter.value = ','
  scheduleConvert.cancel()
  void convert()
})

onBeforeUnmount(() => {
  scheduleConvert.cancel()
  csvWorker.dispose()
})

function swap(): void {
  const previousOutput = output.value
  const nextDirection: CsvDirection = direction.value === 'csv-to-json' ? 'json-to-csv' : 'csv-to-json'
  if (nextDirection === 'csv-to-json') delimiter.value = summary.value?.delimiter ?? 'auto'
  direction.value = nextDirection
  input.value = previousOutput
}

function loadSample(): void {
  input.value = SAMPLES[direction.value]
}

function download(): void {
  const isJson = direction.value === 'csv-to-json'
  const blob = new Blob([output.value], { type: isJson ? 'application/json' : 'text/csv' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = isJson ? 'data.json' : 'data.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

const summaryText = computed(() => {
  if (!summary.value) return ''
  const parts = [
    `${summary.value.rows.toLocaleString('en-US')} ${summary.value.rows === 1 ? 'row' : 'rows'}`,
    `${summary.value.columns.toLocaleString('en-US')} ${summary.value.columns === 1 ? 'column' : 'columns'}`,
  ]
  if (direction.value === 'csv-to-json') parts.push(`delimiter: ${DELIMITER_LABELS[summary.value.delimiter].toLowerCase()}`)
  return parts.join(' · ')
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center gap-2">
        <div
          role="tablist"
          aria-label="Conversion direction"
          class="inline-flex rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            v-for="item in DIRECTIONS"
            :key="item.value"
            type="button"
            role="tab"
            :aria-selected="direction === item.value"
            :class="[
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              direction === item.value
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="direction = item.value"
          >
            {{ item.label }}
          </button>
        </div>

        <button
          type="button"
          :disabled="!output"
          class="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          @click="swap"
        >
          Swap Input & Output
        </button>

        <button
          type="button"
          class="rounded-md px-2.5 py-1.5 text-xs font-medium text-accent-600 hover:bg-accent-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 sm:ml-auto dark:text-accent-400 dark:hover:bg-accent-950/50"
          @click="loadSample"
        >
          Load sample
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div class="flex items-center gap-2">
          <label :for="delimiterId" class="text-sm text-stone-700 dark:text-stone-200">Delimiter</label>
          <select
            :id="delimiterId"
            v-model="delimiter"
            class="h-9 rounded-md border border-stone-200 bg-white px-2.5 text-sm text-stone-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          >
            <option v-for="option in delimiterOptions" :key="option" :value="option">{{ DELIMITER_LABELS[option] }}</option>
          </select>
        </div>

        <template v-if="direction === 'csv-to-json'">
          <div class="flex items-center gap-2">
            <input :id="headerId" v-model="header" type="checkbox" class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500" />
            <label :for="headerId" class="text-sm text-stone-700 dark:text-stone-200">First row is a header</label>
          </div>
          <div class="flex items-center gap-2">
            <input :id="inferId" v-model="inferTypes" type="checkbox" class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500" />
            <label :for="inferId" class="text-sm text-stone-700 dark:text-stone-200">Convert numbers, true/false, and null</label>
          </div>
        </template>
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
          :label="direction === 'csv-to-json' ? 'CSV' : 'JSON'"
          :placeholder="direction === 'csv-to-json' ? 'Paste CSV data here...' : 'Paste a JSON array here...'"
          :rows="14"
          :error="Boolean(error)"
          :show-copy="false"
          allow-upload
          :upload-accept="
            direction === 'csv-to-json'
              ? '.csv,.tsv,.txt,text/csv,text/plain'
              : '.json,.txt,application/json,text/plain'
          "
        />
        <div class="flex flex-col gap-2">
          <CodeArea
            v-model="output"
            :label="direction === 'csv-to-json' ? 'JSON Output' : 'CSV Output'"
            placeholder="The converted result will appear here automatically..."
            :rows="14"
            readonly
          />
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="font-mono text-xs text-stone-500 dark:text-stone-400" aria-live="polite">
              {{ processing ? 'Processing...' : summaryText }}
            </p>
            <button
              type="button"
              :disabled="!output"
              class="inline-flex h-8 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 text-xs font-medium text-stone-800 transition-colors enabled:hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:enabled:hover:border-stone-400"
              @click="download"
            >
              <i class="bi bi-download leading-none" aria-hidden="true" />
              Download {{ direction === 'csv-to-json' ? '.json' : '.csv' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </ToolLayout>
</template>
