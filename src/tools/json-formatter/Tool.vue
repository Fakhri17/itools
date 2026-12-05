<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import {
  runJsonTask,
  type JsonAction,
  type JsonErrorDetail,
  type JsonTask,
  type JsonTaskResult,
} from '@/lib/jsonFormatter'
import { createWorkerClient, isAbortError } from '@/lib/workerClient'
import meta from './meta'

const WORKER_THRESHOLD_CHARS = 200_000

const SUCCESS_MESSAGES: Record<JsonAction, string> = {
  format: 'Valid JSON, formatted successfully.',
  minify: 'Valid JSON, minified successfully.',
  validate: 'Valid JSON.',
}

const SAMPLE_JSON = JSON.stringify(
  {
    name: 'itools',
    offline: true,
    version: 1,
    features: ['format', 'minify', 'validate'],
  },
  null,
  2,
)

const input = ref('')
const output = ref('')
const indentOption = ref<'2' | '4' | 'tab'>('2')
const sortKeys = ref(false)
const lastTransformAction = ref<'format' | 'minify' | null>(null)
const errorDetail = ref<JsonErrorDetail | null>(null)
const statusMessage = ref('')
const processing = ref(false)

const jsonWorker = createWorkerClient<JsonTask, JsonTaskResult>(
  () => new Worker(new URL('./json.worker.ts', import.meta.url), { type: 'module' }),
)

let requestCounter = 0

const resolvedIndent = computed<number | '\t'>(() => {
  if (indentOption.value === 'tab') return '\t'
  return Number(indentOption.value)
})

function applyResult(action: JsonAction, result: JsonTaskResult): void {
  if (result.ok) {
    if (result.value !== null) output.value = result.value
    errorDetail.value = null
    statusMessage.value = SUCCESS_MESSAGES[action]
  } else {
    errorDetail.value = result.error
    statusMessage.value = ''
  }
}

async function execute(action: JsonAction): Promise<void> {
  if (action === 'format' || action === 'minify') {
    lastTransformAction.value = action
  }
  const task: JsonTask = {
    action,
    input: input.value,
    indent: resolvedIndent.value,
    sortKeys: sortKeys.value,
  }
  const token = ++requestCounter
  jsonWorker.cancel()

  if (task.input.length < WORKER_THRESHOLD_CHARS) {
    processing.value = false
    applyResult(action, runJsonTask(task))
    return
  }

  processing.value = true
  try {
    const result = await jsonWorker.run(task)
    if (token === requestCounter) applyResult(action, result)
  } catch (err: unknown) {
    if (isAbortError(err) || token !== requestCounter) return
    errorDetail.value = {
      message: err instanceof Error ? err.message : 'Failed to process JSON.',
      line: null,
      column: null,
      position: null,
    }
    statusMessage.value = ''
  } finally {
    if (token === requestCounter) processing.value = false
  }
}

function loadSample(): void {
  input.value = SAMPLE_JSON
  void execute('format')
}

function handleClear(): void {
  requestCounter += 1
  jsonWorker.cancel()
  processing.value = false
  lastTransformAction.value = null
  output.value = ''
  errorDetail.value = null
  statusMessage.value = ''
}

watch([indentOption, sortKeys], () => {
  if (input.value.trim() && lastTransformAction.value) {
    void execute(lastTransformAction.value)
  }
})

onBeforeUnmount(() => {
  jsonWorker.dispose()
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          :disabled="processing"
          class="rounded-md bg-accent-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-60"
          @click="execute('format')"
        >
          Format
        </button>
        <button
          type="button"
          :disabled="processing"
          class="rounded-md border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          @click="execute('minify')"
        >
          Minify
        </button>
        <button
          type="button"
          :disabled="processing"
          class="rounded-md border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          @click="execute('validate')"
        >
          Validate
        </button>
        <span
          v-if="processing"
          role="status"
          class="text-xs text-stone-500 dark:text-stone-400"
        >
          Processing large JSON...
        </span>

        <div class="ml-auto flex flex-wrap items-center gap-3">
          <label class="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300">
            <input
              v-model="sortKeys"
              type="checkbox"
              class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            />
            <span>Sort keys</span>
          </label>

          <label class="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300">
            <span>Indentation</span>
            <select
              v-model="indentOption"
              class="rounded-md border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
            >
              <option value="2">2 spaces</option>
              <option value="4">4 spaces</option>
              <option value="tab">Tab</option>
            </select>
          </label>

          <button
            type="button"
            class="rounded-md px-2.5 py-1.5 text-xs font-medium text-accent-600 hover:bg-accent-50 dark:text-accent-400 dark:hover:bg-accent-950/50"
            @click="loadSample"
          >
            Load sample
          </button>
        </div>
      </div>

      <div
        v-if="errorDetail"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        <p class="font-medium">Invalid JSON</p>
        <p class="mt-0.5 font-mono text-xs">{{ errorDetail.message }}</p>
        <p v-if="errorDetail.line !== null && errorDetail.column !== null" class="mt-1 text-xs">
          Error at line {{ errorDetail.line }}, column {{ errorDetail.column }}
          <span v-if="errorDetail.position !== null">(index {{ errorDetail.position }})</span>
        </p>
      </div>

      <div
        v-else-if="statusMessage"
        class="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
      >
        {{ statusMessage }}
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodeArea
          v-model="input"
          label="Input JSON"
          placeholder='Paste JSON or drop a .json file here, e.g. {"hello":"world"}'
          :rows="12"
          :error="errorDetail !== null"
          allow-upload
          upload-accept=".json,.txt,application/json,text/plain"
          @upload="execute('format')"
          @clear="handleClear"
        />
        <CodeArea
          v-model="output"
          label="Output"
          placeholder="Formatted or minified JSON will appear here..."
          :rows="12"
          readonly
          download-filename="formatted.json"
          download-mime="application/json;charset=utf-8"
        />
      </div>
    </div>
  </ToolLayout>
</template>
