<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import { debounce } from '@/lib/debounce'
import { analyzeText, getLimitStatus, type LimitStatus, type TextStats } from '@/lib/textStats'
import meta from './meta'

interface CharacterLimit {
  label: string
  limit: number
}

const LARGE_INPUT_CHARS = 50_000
const LARGE_INPUT_DELAY_MS = 250

const CHARACTER_LIMITS: readonly CharacterLimit[] = [
  { label: 'SEO title', limit: 60 },
  { label: 'Meta description', limit: 160 },
  { label: 'X / Twitter', limit: 280 },
]

const BAR_CLASS: Record<LimitStatus, string> = {
  empty: 'bg-stone-300 dark:bg-stone-700',
  ok: 'bg-accent-500',
  near: 'bg-amber-500',
  over: 'bg-rose-500',
}

const TEXT_CLASS: Record<LimitStatus, string> = {
  empty: 'text-stone-500 dark:text-stone-400',
  ok: 'text-stone-500 dark:text-stone-400',
  near: 'text-amber-700 dark:text-amber-400',
  over: 'text-rose-700 dark:text-rose-400',
}

const textareaId = useId()
const input = ref('')
const stats = ref<TextStats>(analyzeText(''))

function update(): void {
  stats.value = analyzeText(input.value)
}

const scheduleUpdate = debounce(update, LARGE_INPUT_DELAY_MS)

watch(input, (value) => {
  if (value.length > LARGE_INPUT_CHARS) {
    scheduleUpdate()
  } else {
    scheduleUpdate.cancel()
    update()
  }
})

onBeforeUnmount(() => {
  scheduleUpdate.cancel()
})

function formatNumber(value: number): string {
  return value.toLocaleString('en-US')
}

function formatReadingTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (minutes === 0) return `${seconds} sec`
  if (seconds === 0) return `${formatNumber(minutes)} min`
  return `${formatNumber(minutes)} min ${seconds} sec`
}

const statItems = computed(() => [
  { label: 'Words', value: formatNumber(stats.value.words) },
  { label: 'Characters', value: formatNumber(stats.value.characters) },
  { label: 'Characters (no spaces)', value: formatNumber(stats.value.charactersNoSpaces) },
  { label: 'Sentences', value: formatNumber(stats.value.sentences) },
  { label: 'Paragraphs', value: formatNumber(stats.value.paragraphs) },
  { label: 'Lines', value: formatNumber(stats.value.lines) },
  { label: 'Reading time', value: formatReadingTime(stats.value.readingTimeSeconds) },
])

const limitItems = computed(() =>
  CHARACTER_LIMITS.map(({ label, limit }) => {
    const count = stats.value.characters
    const status = getLimitStatus(count, limit)
    return {
      label,
      limit,
      count,
      status,
      percent: Math.min(100, (count / limit) * 100),
      message:
        status === 'over'
          ? `Over by ${formatNumber(count - limit)} characters`
          : `${formatNumber(limit - count)} characters left`,
    }
  }),
)
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div class="flex flex-col gap-2 lg:col-span-2">
        <div class="flex items-center justify-between gap-2">
          <label :for="textareaId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
            Text
          </label>
          <button
            type="button"
            :disabled="!input"
            class="inline-flex h-7 items-center rounded-md border border-stone-300 bg-white px-2.5 text-xs font-medium text-stone-800 transition-colors enabled:hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:enabled:hover:border-stone-400"
            @click="input = ''"
          >
            Clear
          </button>
        </div>
        <textarea
          :id="textareaId"
          v-model="input"
          rows="16"
          placeholder="Type or paste text here..."
          class="w-full rounded-md border border-stone-300 bg-white p-3.5 text-[15px] leading-relaxed text-stone-900 transition placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-accent-400"
        />
      </div>

      <div class="flex flex-col gap-6">
        <section>
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Statistics
          </h2>
          <dl class="mt-2 divide-y divide-stone-300/80 dark:divide-stone-800">
            <div
              v-for="item in statItems"
              :key="item.label"
              class="flex items-baseline justify-between gap-4 py-2"
            >
              <dt class="text-sm text-stone-600 dark:text-stone-400">{{ item.label }}</dt>
              <dd class="font-mono text-sm font-medium tabular-nums text-stone-900 dark:text-stone-100">
                {{ item.value }}
              </dd>
            </div>
          </dl>
        </section>

        <section>
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Character limits
          </h2>
          <ul class="mt-3 flex flex-col gap-4">
            <li v-for="item in limitItems" :key="item.label">
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-stone-700 dark:text-stone-300">{{ item.label }}</span>
                <span :class="['font-mono text-xs tabular-nums', TEXT_CLASS[item.status]]">
                  {{ formatNumber(item.count) }} / {{ item.limit }}
                </span>
              </div>
              <div class="mt-1.5 h-1.5 overflow-hidden bg-stone-200 dark:bg-stone-800" aria-hidden="true">
                <div
                  :class="['h-full transition-[width]', BAR_CLASS[item.status]]"
                  :style="{ width: `${item.percent}%` }"
                />
              </div>
              <p :class="['mt-1 font-mono text-xs', TEXT_CLASS[item.status]]">{{ item.message }}</p>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </ToolLayout>
</template>
