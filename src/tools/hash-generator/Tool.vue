<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import FileDrop from '@/components/ui/FileDrop.vue'
import {
  HASH_ALGORITHMS,
  hashFile,
  hashText,
  type HashAlgorithm,
  type HashResults,
} from '@/lib/hash'
import meta from './meta'

type InputMode = 'text' | 'file'

const mode = ref<InputMode>('text')
const textInput = ref('')
const uppercase = ref(false)
const loading = ref(false)
const error = ref('')
const results = ref<HashResults | null>(null)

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

async function handleFileSelect(file: File): Promise<void> {
  const token = ++requestCounter
  error.value = ''
  loading.value = true

  try {
    const computedHashes = await hashFile(file)
    if (token === requestCounter) {
      results.value = computedHashes
    }
  } catch (err: unknown) {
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

function handleFileClear(): void {
  requestCounter += 1
  results.value = null
  error.value = ''
}

function switchMode(nextMode: InputMode): void {
  mode.value = nextMode
  error.value = ''
  results.value = null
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

watch(textInput, () => {
  if (mode.value === 'text') {
    void computeTextHash()
  }
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Sumber input hash"
          class="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'text'"
            :class="[
              'rounded-lg px-3.5 py-1.5 text-sm font-medium transition',
              mode === 'text'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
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
              'rounded-lg px-3.5 py-1.5 text-sm font-medium transition',
              mode === 'file'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
            ]"
            @click="switchMode('file')"
          >
            File
          </button>
        </div>

        <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input
            v-model="uppercase"
            type="checkbox"
            class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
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
        @clear="handleFileClear"
      />

      <div
        v-if="error"
        role="alert"
        class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <div v-if="loading" class="text-sm text-slate-500 dark:text-slate-400">
        Menghitung hash...
      </div>

      <div v-if="formattedResults.length > 0" class="flex flex-col gap-3">
        <div
          v-for="item in formattedResults"
          :key="item.algorithm"
          class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
        >
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {{ item.algorithm }}
            </span>
            <CopyButton :text="item.value" />
          </div>
          <p class="break-all font-mono text-xs leading-relaxed text-slate-900 dark:text-slate-100">
            {{ item.value }}
          </p>
        </div>
      </div>
    </div>
  </ToolLayout>
</template>
