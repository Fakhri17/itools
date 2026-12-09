<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import { jsonToTypeScript } from '@/lib/jsonToTs'
import meta from './meta'

const SAMPLE_JSON = JSON.stringify(
  {
    id: 101,
    username: 'ada_lovelace',
    active: true,
    profile: {
      fullName: 'Ada Lovelace',
      website: null,
    },
    roles: ['admin', 'editor'],
    projects: [
      { id: 1, name: 'itools', stars: 42 },
      { id: 2, name: 'engine', stars: 108, archived: false },
    ],
  },
  null,
  2,
)

const rootNameId = useId()
const exportId = useId()
const readonlyId = useId()

const input = ref(SAMPLE_JSON)
const rootName = ref('Root')
const useTypeAlias = ref(false)
const exportTypes = ref(true)
const readonlyProps = ref(false)

const conversion = computed<{ output: string; error: string }>(() => {
  if (!input.value.trim()) return { output: '', error: '' }
  try {
    const output = jsonToTypeScript(input.value, {
      rootName: rootName.value,
      useTypeAlias: useTypeAlias.value,
      exportTypes: exportTypes.value,
      readonlyProps: readonlyProps.value,
    })
    return { output, error: '' }
  } catch (err: unknown) {
    return {
      output: '',
      error: err instanceof Error ? err.message : 'Failed to convert JSON to TypeScript.',
    }
  }
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div class="flex items-center gap-2">
          <label :for="rootNameId" class="text-xs font-medium text-stone-600 dark:text-stone-300">
            Root name
          </label>
          <input
            :id="rootNameId"
            v-model="rootName"
            type="text"
            placeholder="Root"
            spellcheck="false"
            class="w-36 rounded-md border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs text-stone-900 focus:border-accent-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          />
        </div>

        <div
          role="group"
          aria-label="Declaration style"
          class="inline-flex rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            type="button"
            :aria-pressed="!useTypeAlias"
            :class="[
              'rounded-md px-3 py-1 font-mono text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              !useTypeAlias
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="useTypeAlias = false"
          >
            interface
          </button>
          <button
            type="button"
            :aria-pressed="useTypeAlias"
            :class="[
              'rounded-md px-3 py-1 font-mono text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              useTypeAlias
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="useTypeAlias = true"
          >
            type
          </button>
        </div>

        <label :for="exportId" class="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-200">
          <input
            :id="exportId"
            v-model="exportTypes"
            type="checkbox"
            class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
          />
          <span><code class="font-mono">export</code></span>
        </label>

        <label :for="readonlyId" class="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-200">
          <input
            :id="readonlyId"
            v-model="readonlyProps"
            type="checkbox"
            class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
          />
          <span><code class="font-mono">readonly</code></span>
        </label>

        <button
          type="button"
          class="ml-auto rounded-md px-2.5 py-1.5 text-xs font-medium text-accent-700 hover:bg-accent-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-accent-400 dark:hover:bg-accent-950/50"
          @click="input = SAMPLE_JSON"
        >
          Load sample
        </button>
      </div>

      <div
        v-if="conversion.error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ conversion.error }}
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodeArea
          v-model="input"
          label="JSON Input"
          placeholder='Paste JSON or drop a .json file here...'
          :rows="16"
          :error="Boolean(conversion.error)"
          allow-upload
          upload-accept=".json,.txt,application/json,text/plain"
        />
        <CodeArea
          :model-value="conversion.output"
          label="TypeScript Output"
          placeholder="Generated TypeScript types will appear here..."
          :rows="16"
          readonly
          download-filename="types.ts"
          download-mime="text/plain;charset=utf-8"
        />
      </div>
    </div>
  </ToolLayout>
</template>
