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

const TEXT_HASH_DELAY_MS = 150

const mode = ref<InputMode>('text')
const textInput = ref('')
const uppercase = ref(false)
const loading = ref(false)
const error = ref('')
const results = ref<HashResults | null>(null)

const hashWorker = createWorkerClient<File, HashResults>(
  () => new Worker(new URL('./hash.worker.ts', import.meta.url), { type: 'module' }),
)

let requestCounter = 0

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
      error.value = err instanceof Error ? err.message : 'Gagal menghitung hash.'
    }
  } finally {
    if (token === requestCounter) {
      loading.value = false
    }
  }
}

const scheduleTextHash = debounce(() => void computeTextHash(), TEXT_HASH_DELAY_MS)

async function handleFileSelect(file: File): Promise<void> {
  hashWorker.cancel()
  const token = ++requestCounter
  error.value = ''
  results.value = null
  loading.value = true

  try {
    const computedHashes = await hashWorker.run(file)
    if (token === requestCounter) {
      results.value = computedHashes
    }
  } catch (err: unknown) {
    if (isAbortError(err)) return
    if (token === requestCounter) {
      results.value = null
      error.value = err instanceof Error ? err.message : 'Gagal membaca dan menghitung hash file.'
    }
  } finally {
    if (token === requestCounter) {
      loading.value = false
    }
  }
}

function resetResults(): void {
  requestCounter += 1
  scheduleTextHash.cancel()
  hashWorker.cancel()
  loading.value = false
  error.value = ''
  results.value = null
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
      value: uppercase.value ? raw.toUpperCase() : raw,
    }
  })
})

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
          aria-label="Sumber input hash"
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
            Teks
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
          <span>Huruf besar (HEX)</span>
        </label>
      </div>

      <CodeArea
        v-if="mode === 'text'"
        v-model="textInput"
        label="Teks"
        placeholder="Ketik atau tempel teks untuk dihitung nilai hash-nya..."
        :rows="5"
        :show-copy="false"
      />

      <FileDrop
        v-else
        :disabled="loading"
        @select="handleFileSelect"
        @clear="resetResults"
      />

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <div v-if="loading" class="text-sm text-stone-500 dark:text-stone-400">
        Menghitung hash...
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
    </div>
  </ToolLayout>
</template>
