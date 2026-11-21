<script setup lang="ts">
import { computed, ref } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import {
  formatJson,
  minifyJson,
  validateJson,
  type JsonErrorDetail,
} from '@/lib/jsonFormatter'
import meta from './meta'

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
const errorDetail = ref<JsonErrorDetail | null>(null)
const statusMessage = ref('')

const resolvedIndent = computed<number | '\t'>(() => {
  if (indentOption.value === 'tab') return '\t'
  return Number(indentOption.value)
})

function handleFormat(): void {
  const result = formatJson(input.value, resolvedIndent.value)
  if (result.ok) {
    output.value = result.value
    errorDetail.value = null
    statusMessage.value = 'JSON valid dan berhasil diformat.'
  } else {
    errorDetail.value = result.error
    statusMessage.value = ''
  }
}

function handleMinify(): void {
  const result = minifyJson(input.value)
  if (result.ok) {
    output.value = result.value
    errorDetail.value = null
    statusMessage.value = 'JSON valid dan berhasil diminify.'
  } else {
    errorDetail.value = result.error
    statusMessage.value = ''
  }
}

function handleValidate(): void {
  const result = validateJson(input.value)
  if (result.ok) {
    errorDetail.value = null
    statusMessage.value = 'JSON valid.'
  } else {
    errorDetail.value = result.error
    statusMessage.value = ''
  }
}

function loadSample(): void {
  input.value = SAMPLE_JSON
  handleFormat()
}

function handleClear(): void {
  output.value = ''
  errorDetail.value = null
  statusMessage.value = ''
}
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="rounded-md bg-accent-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
          @click="handleFormat"
        >
          Format
        </button>
        <button
          type="button"
          class="rounded-md border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          @click="handleMinify"
        >
          Minify
        </button>
        <button
          type="button"
          class="rounded-md border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          @click="handleValidate"
        >
          Validasi
        </button>

        <label class="ml-auto flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300">
          <span>Indentasi</span>
          <select
            v-model="indentOption"
            class="rounded-md border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
          >
            <option value="2">2 spasi</option>
            <option value="4">4 spasi</option>
            <option value="tab">Tab</option>
          </select>
        </label>

        <button
          type="button"
          class="rounded-md px-2.5 py-1.5 text-xs font-medium text-accent-600 hover:bg-accent-50 dark:text-accent-400 dark:hover:bg-accent-950/50"
          @click="loadSample"
        >
          Isi contoh
        </button>
      </div>

      <div
        v-if="errorDetail"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        <p class="font-medium">JSON tidak valid</p>
        <p class="mt-0.5 font-mono text-xs">{{ errorDetail.message }}</p>
        <p v-if="errorDetail.line !== null && errorDetail.column !== null" class="mt-1 text-xs">
          Posisi error: Baris {{ errorDetail.line }}, Kolom {{ errorDetail.column }}
          <span v-if="errorDetail.position !== null">(indeks {{ errorDetail.position }})</span>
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
          placeholder='Tempel JSON di sini, contoh: {"halo":"dunia"}'
          :rows="12"
          :error="errorDetail !== null"
          @clear="handleClear"
        />
        <CodeArea
          v-model="output"
          label="Hasil"
          placeholder="Hasil format atau minify akan muncul di sini..."
          :rows="12"
          readonly
        />
      </div>
    </div>
  </ToolLayout>
</template>
