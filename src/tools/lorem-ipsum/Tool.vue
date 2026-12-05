<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import { LOREM_LIMITS, generateLorem, type LoremUnit } from '@/lib/loremIpsum'
import meta from './meta'

const UNITS: readonly { value: LoremUnit; label: string }[] = [
  { value: 'paragraphs', label: 'Paragraphs' },
  { value: 'sentences', label: 'Sentences' },
  { value: 'words', label: 'Words' },
]

const countId = useId()
const startId = useId()
const htmlId = useId()
const countErrorId = useId()

const unit = ref<LoremUnit>('paragraphs')
const count = ref<number | string>(3)
const startWithLorem = ref(true)
const asHtml = ref(false)
const output = ref('')

const limit = computed(() => LOREM_LIMITS[unit.value])
const countValue = computed(() => {
  const value = Number(count.value)
  return count.value !== '' && Number.isInteger(value) && value >= 1 && value <= limit.value ? value : null
})

function generate(): void {
  if (countValue.value === null) return
  output.value = generateLorem({
    unit: unit.value,
    count: countValue.value,
    startWithLorem: startWithLorem.value,
    asHtml: asHtml.value,
  })
}

watch([unit, countValue, startWithLorem, asHtml], generate, { immediate: true })
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-end gap-x-5 gap-y-4">
        <div class="flex flex-col gap-1.5">
          <label :for="countId" class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Count
          </label>
          <input
            :id="countId"
            v-model.number="count"
            type="number"
            min="1"
            :max="limit"
            step="1"
            inputmode="numeric"
            :aria-invalid="countValue === null"
            :aria-describedby="countValue === null ? countErrorId : undefined"
            :class="[
              'h-10 w-28 rounded-md border bg-white px-3 font-mono text-sm text-stone-900 focus:ring-2 focus:outline-none dark:bg-stone-950 dark:text-stone-100',
              countValue === null
                ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20'
                : 'border-stone-200 focus:border-accent-500 focus:ring-accent-500/20 dark:border-stone-700',
            ]"
          />
        </div>

        <div
          role="group"
          aria-label="Unit"
          class="inline-flex rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            v-for="option in UNITS"
            :key="option.value"
            type="button"
            :aria-pressed="unit === option.value"
            :class="[
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              unit === option.value
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="unit = option.value"
          >
            {{ option.label }}
          </button>
        </div>

        <button
          type="button"
          :disabled="countValue === null"
          class="inline-flex h-10 items-center gap-2 rounded-md bg-accent-600 px-4 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50"
          @click="generate"
        >
          <i class="bi bi-arrow-clockwise leading-none" aria-hidden="true" />
          Regenerate
        </button>
      </div>

      <p v-if="countValue === null" :id="countErrorId" class="-mt-2 text-xs text-rose-700 dark:text-rose-400">
        Count must be a whole number from 1 to {{ limit.toLocaleString('en-US') }}.
      </p>

      <div class="flex flex-wrap gap-x-6 gap-y-2">
        <div class="flex items-center gap-2">
          <input :id="startId" v-model="startWithLorem" type="checkbox" class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500" />
          <label :for="startId" class="text-sm text-stone-700 dark:text-stone-200">Start with "Lorem ipsum dolor sit amet"</label>
        </div>
        <div class="flex items-center gap-2">
          <input :id="htmlId" v-model="asHtml" type="checkbox" class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500" />
          <label :for="htmlId" class="text-sm text-stone-700 dark:text-stone-200">Wrap in &lt;p&gt; tags</label>
        </div>
      </div>

      <CodeArea
        v-model="output"
        label="Output"
        :rows="14"
        readonly
        :download-filename="asHtml ? 'lorem-ipsum.html' : 'lorem-ipsum.txt'"
        :download-mime="asHtml ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8'"
      />
    </div>
  </ToolLayout>
</template>
