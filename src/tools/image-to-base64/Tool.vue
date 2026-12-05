<script setup lang="ts">
import { computed, ref } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import FileDrop from '@/components/ui/FileDrop.vue'
import {
  buildDataUriSnippets,
  readAsDataUri,
  validateImageFile,
  type DataUriSnippetId,
} from '@/lib/dataUri'
import meta from './meta'

const file = ref<File | null>(null)
const dataUri = ref('')
const selected = ref<DataUriSnippetId>('dataUri')
const loading = ref(false)
const error = ref('')

let requestCounter = 0

function reset(): void {
  requestCounter += 1
  file.value = null
  dataUri.value = ''
  loading.value = false
  error.value = ''
}

async function handleFileSelect(selectedFile: File): Promise<void> {
  reset()
  const validationError = validateImageFile(selectedFile)
  if (validationError) {
    error.value = validationError
    return
  }

  const token = requestCounter
  loading.value = true
  try {
    const result = await readAsDataUri(selectedFile)
    if (token !== requestCounter) return
    file.value = selectedFile
    dataUri.value = result
  } catch (err: unknown) {
    if (token === requestCounter) error.value = err instanceof Error ? err.message : 'Failed to read the file.'
  } finally {
    if (token === requestCounter) loading.value = false
  }
}

const snippets = computed(() => {
  if (!file.value || !dataUri.value) return []
  const altText = file.value.name.replace(/\.[^.]+$/, '')
  return buildDataUriSnippets(dataUri.value, altText)
})

const activeSnippet = computed(() => snippets.value.find((item) => item.id === selected.value) ?? null)

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes.toLocaleString('en-US')} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString('en-US', { maximumFractionDigits: 1 })} KB`
  return `${(bytes / (1024 * 1024)).toLocaleString('en-US', { maximumFractionDigits: 2 })} MB`
}

const details = computed(() => {
  const current = file.value
  const base64 = snippets.value.find((item) => item.id === 'base64')
  if (!current || !base64) return []
  return [
    { label: 'Type', value: current.type },
    { label: 'Original size', value: formatBytes(current.size) },
    { label: 'Base64 length', value: `${base64.value.length.toLocaleString('en-US')} characters` },
  ]
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <FileDrop
        accept="image/*"
        label="Drag and drop an image here, or click to browse"
        hint="Any image format up to 5 MB. Images are read locally and never uploaded."
        @select="handleFileSelect"
        @clear="reset"
      />

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <p v-if="loading" class="text-sm text-stone-500 dark:text-stone-400" aria-live="polite">Reading image...</p>

      <section v-if="activeSnippet" class="flex flex-col gap-5 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <div class="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,14rem)_1fr]">
          <div class="flex items-center justify-center rounded-md border border-stone-200 bg-stone-100 p-3 dark:border-stone-800 dark:bg-stone-950">
            <img :src="dataUri" alt="Preview of the selected image" class="max-h-48 w-auto max-w-full object-contain" />
          </div>
          <dl class="divide-y divide-stone-300/80 self-start dark:divide-stone-800">
            <div v-for="item in details" :key="item.label" class="flex items-baseline justify-between gap-4 py-2">
              <dt class="text-sm text-stone-600 dark:text-stone-400">{{ item.label }}</dt>
              <dd class="font-mono text-sm tabular-nums text-stone-900 dark:text-stone-100">{{ item.value }}</dd>
            </div>
          </dl>
        </div>

        <div
          role="group"
          aria-label="Output format"
          class="inline-flex w-fit flex-wrap rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            v-for="item in snippets"
            :key="item.id"
            type="button"
            :aria-pressed="selected === item.id"
            :class="[
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              selected === item.id
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="selected = item.id"
          >
            {{ item.label }}
          </button>
        </div>

        <CodeArea
          :model-value="activeSnippet.value"
          :label="activeSnippet.label"
          :rows="8"
          readonly
          download-filename="image-base64.txt"
        />
      </section>
    </div>
  </ToolLayout>
</template>
