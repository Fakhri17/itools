<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import { CASE_OPTIONS, convertCase, type CaseOption } from '@/lib/caseConverter'
import { debounce } from '@/lib/debounce'
import meta from './meta'

interface CaseResult extends CaseOption {
  value: string
}

const LARGE_INPUT_CHARS = 50_000
const LARGE_INPUT_DELAY_MS = 250

const input = ref('')
const results = ref<CaseResult[]>([])

function update(): void {
  results.value = CASE_OPTIONS.map((option) => ({
    ...option,
    value: input.value ? convertCase(input.value, option.id) : '',
  }))
}

const scheduleUpdate = debounce(update, LARGE_INPUT_DELAY_MS)

watch(
  input,
  (value) => {
    if (value.length > LARGE_INPUT_CHARS) {
      scheduleUpdate()
    } else {
      scheduleUpdate.cancel()
      update()
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  scheduleUpdate.cancel()
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <CodeArea
        v-model="input"
        label="Text"
        placeholder="Type or paste text, for example: new user name"
        :rows="6"
        :show-copy="false"
      />

      <section class="flex flex-col gap-2">
        <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Results
        </h2>
        <p class="text-xs text-stone-500 dark:text-stone-400">
          Formats like camelCase and snake_case are applied per line, so you can convert a whole list of names at once.
        </p>
        <ul class="mt-1 divide-y divide-stone-300/80 dark:divide-stone-800">
          <li
            v-for="item in results"
            :key="item.id"
            class="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:gap-4"
          >
            <span class="w-36 shrink-0 pt-0.5 font-mono text-xs text-stone-500 dark:text-stone-400">
              {{ item.label }}
            </span>
            <pre
              :class="[
                'max-h-40 min-w-0 flex-1 overflow-auto font-mono text-sm break-all whitespace-pre-wrap',
                item.value ? 'text-stone-900 dark:text-stone-100' : 'text-stone-400 dark:text-stone-500',
              ]"
            >{{ item.value || item.example }}</pre>
            <CopyButton :text="item.value" class="self-start" />
          </li>
        </ul>
      </section>
    </div>
  </ToolLayout>
</template>
