<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import FileDrop from '@/components/ui/FileDrop.vue'
import { debounce } from '@/lib/debounce'
import { HASH_ALGORITHMS, hashText, type HashAlgorithm, type HashResults } from '@/lib/hash'
import { createWorkerClient, isAbortError } from '@/lib/workerClient'
import meta from './meta'

type InputMode = 'text' | 'file'

interface FileHashEntry {
  id: string
  name: string
  size: number
  hashes: HashResults | null
  error: string
}

const TEXT_HASH_DELAY_MS = 150

const mode = ref<InputMode>('text')
const textInput = ref('')
const uppercase = ref(false)
const loading = ref(false)
const progressText = ref('')
const error = ref('')
const results = ref<HashResults | null>(null)
const fileResults = ref<FileHashEntry[]>([])

const hashWorker = createWorkerClient<File, HashResults>(
  () => new Worker(new URL('./hash.worker.ts', import.meta.url), { type: 'module' }),
)

let requestCounter = 0

function formatCase(value: string): string {
  return uppercase.value ? value.toUpperCase() : value
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

async function computeTextHash(): Promise<void> {
  const token = ++requestCounter
  error.value = ''

  if (!textInput.value) {
    results.value = null
    return
  }

  loading.value = true
  try {
    const computedHashes = await hashText(textInput.value)
    if (token === requestCounter) {
      results.value = computedHashes
    }
  } catch (err: unknown) {
    if (token === requestCounter) {
      results.value = null
      error.value = err instanceof Error ? err.message : 'Failed to compute the hash.'
    }
  } finally {
    if (token === requestCounter) {
      loading.value = false
    }
  }
}

const scheduleTextHash = debounce(() => void computeTextHash(), TEXT_HASH_DELAY_MS)

async function handleFilesSelect(selected: File[]): Promise<void> {
  hashWorker.cancel()
  const token = ++requestCounter
  error.value = ''
  results.value = null
  fileResults.value = []

  if (selected.length === 0) return

  loading.value = true
  progressText.value =
    selected.length > 1 ? `Computing hash for file 1 of ${selected.length}...` : 'Computing hash...'

  if (selected.length === 1 && selected[0]) {
    try {
      const computedHashes = await hashWorker.run(selected[0])
      if (token === requestCounter) {
        results.value = computedHashes
      }
    } catch (err: unknown) {
      if (isAbortError(err)) return
      if (token === requestCounter) {
        results.value = null
        error.value = err instanceof Error ? err.message : 'Failed to read and hash the file.'
      }
    } finally {
      if (token === requestCounter) {
        loading.value = false
        progressText.value = ''
      }
    }
    return
  }

  const nextEntries: FileHashEntry[] = []
  try {
    for (let index = 0; index < selected.length; index++) {
      const file = selected[index]
      if (!file) continue
      if (token !== requestCounter) return

      progressText.value = `Computing hash for file ${index + 1} of ${selected.length}...`

      try {
        const computedHashes = await hashWorker.run(file)
        if (token !== requestCounter) return
        nextEntries.push({
          id: `${file.name}-${file.size}-${index}`,
          name: file.name,
          size: file.size,
          hashes: computedHashes,
          error: '',
        })
      } catch (err: unknown) {
        if (isAbortError(err) || token !== requestCounter) return
        nextEntries.push({
          id: `${file.name}-${file.size}-${index}`,
          name: file.name,
          size: file.size,
          hashes: null,
          error: err instanceof Error ? err.message : 'Failed to read and hash the file.',
        })
      }
    }

    if (token === requestCounter) {
      fileResults.value = nextEntries
    }
  } finally {
    if (token === requestCounter) {
      loading.value = false
      progressText.value = ''
    }
  }
}

function resetResults(): void {
  requestCounter += 1
  scheduleTextHash.cancel()
  hashWorker.cancel()
  loading.value = false
  progressText.value = ''
  error.value = ''
  results.value = null
  fileResults.value = []
}

function switchMode(nextMode: InputMode): void {
  if (mode.value === nextMode) return
  mode.value = nextMode
  resetResults()
  if (nextMode === 'text' && textInput.value) {
    void computeTextHash()
  }
}

const formattedResults = computed<Array<{ algorithm: HashAlgorithm; value: string }>>(() => {
  if (!results.value) return []
  return HASH_ALGORITHMS.map((algorithm) => {
    const raw = results.value?.[algorithm] ?? ''
    return {
      algorithm,
      value: formatCase(raw),
    }
  })
})

const formattedFileResults = computed(() =>
  fileResults.value.map((entry) => ({
    id: entry.id,
    name: entry.name,
    sizeText: formatFileSize(entry.size),
    error: entry.error,
    items: entry.hashes
      ? HASH_ALGORITHMS.map((algorithm) => ({
          algorithm,
          value: formatCase(entry.hashes?.[algorithm] ?? ''),
        }))
      : [],
  })),
)

const batchExportText = computed(() => {
  if (formattedFileResults.value.length === 0) return ''
  return formattedFileResults.value
    .filter((entry) => entry.items.length > 0)
    .map((entry) => {
      const lines = entry.items.map((item) => `${item.algorithm}: ${item.value}`)
      return `${entry.name}\n${lines.join('\n')}`
    })
    .join('\n\n')
})

function downloadChecksums(): void {
  if (!batchExportText.value) return
  const blob = new Blob([`${batchExportText.value}\n`], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'checksums.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

watch(textInput, (value) => {
  if (mode.value !== 'text') return
  if (value) {
    scheduleTextHash()
  } else {
    scheduleTextHash.cancel()
    void computeTextHash()
  }
})

onBeforeUnmount(() => {
  scheduleTextHash.cancel()
  hashWorker.dispose()
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Hash input source"
          class="inline-flex rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'text'"
            :class="[
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition',
              mode === 'text'
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="switchMode('text')"
          >
            Text
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'file'"
            :class="[
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition',
              mode === 'file'
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="switchMode('file')"
          >
            File
          </button>
        </div>

        <label class="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
          <input
            v-model="uppercase"
            type="checkbox"
            class="h-4 w-4 rounded border-stone-300 text-accent-600 focus:ring-accent-500"
          />
          <span>Uppercase (HEX)</span>
        </label>
      </div>

      <CodeArea
        v-if="mode === 'text'"
        v-model="textInput"
        label="Text"
        placeholder="Type or paste text to hash..."
        :rows="5"
        :show-copy="false"
      />

      <FileDrop
        v-else
        multiple
        label="Drag and drop one or more files here, or click to browse"
        hint="Up to 1 GB per file. Files are hashed locally in your browser and never uploaded."
        :disabled="loading"
        @select-multiple="handleFilesSelect"
        @clear="resetResults"
      />

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <div v-if="loading" class="text-sm text-stone-500 dark:text-stone-400" aria-live="polite">
        {{ progressText || 'Computing hash...' }}
      </div>

      <div v-if="formattedResults.length > 0" class="flex flex-col gap-3">
        <div
          v-for="item in formattedResults"
          :key="item.algorithm"
          class="rounded-md border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950/60"
        >
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-stone-600 dark:text-stone-300">
              {{ item.algorithm }}
            </span>
            <CopyButton :text="item.value" />
          </div>
          <p class="break-all font-mono text-xs leading-relaxed text-stone-900 dark:text-stone-100">
            {{ item.value }}
          </p>
        </div>
      </div>

      <section
        v-else-if="formattedFileResults.length > 0"
        class="flex flex-col gap-4 border-t border-stone-300/80 pt-5 dark:border-stone-800"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Batch hashes ({{ formattedFileResults.length }} files)
          </h2>
          <div v-if="batchExportText" class="flex items-center gap-2">
            <CopyButton :text="batchExportText" label="Copy all" />
            <button
              type="button"
              class="inline-flex h-7 items-center gap-1.5 rounded-md border border-accent-300 bg-accent-50 px-2.5 text-xs font-semibold text-accent-800 transition-colors hover:border-accent-500 hover:bg-accent-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-accent-800 dark:bg-accent-950/60 dark:text-accent-300 dark:hover:border-accent-600 dark:hover:bg-accent-950"
              @click="downloadChecksums"
            >
              <i class="bi bi-download shrink-0 leading-none" aria-hidden="true" />
              <span>Download .txt</span>
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-4">
          <div
            v-for="entry in formattedFileResults"
            :key="entry.id"
            class="rounded-md border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950/60"
          >
            <div class="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 pb-2 dark:border-stone-800">
              <p class="truncate text-sm font-semibold text-stone-900 dark:text-stone-100">
                {{ entry.name }}
              </p>
              <span class="font-mono text-xs text-stone-500 dark:text-stone-400">
                {{ entry.sizeText }}
              </span>
            </div>

            <p v-if="entry.error" class="text-xs text-rose-700 dark:text-rose-400">
              {{ entry.error }}
            </p>

            <div v-else class="flex flex-col gap-2.5">
              <div v-for="item in entry.items" :key="item.algorithm" class="flex flex-col gap-1">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-mono text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                    {{ item.algorithm }}
                  </span>
                  <CopyButton :text="item.value" />
                </div>
                <p class="break-all font-mono text-xs leading-relaxed text-stone-900 dark:text-stone-100">
                  {{ item.value }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </ToolLayout>
</template>
