<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import { describeCron, describeFieldValues, getNextRuns, parseCron, type ParsedCron } from '@/lib/cron'
import meta from './meta'

const NEXT_RUN_COUNT = 8
const CLOCK_INTERVAL_MS = 30_000

const PRESETS: readonly { expression: string; label: string }[] = [
  { expression: '*/5 * * * *', label: 'Every 5 minutes' },
  { expression: '0 * * * *', label: 'Hourly' },
  { expression: '0 9 * * 1-5', label: 'Weekdays 09:00' },
  { expression: '30 2 * * 0', label: 'Sunday 02:30' },
  { expression: '0 0 1 * *', label: 'Start of month' },
  { expression: '@yearly', label: '@yearly' },
]

const inputId = useId()
const errorId = useId()

const expression = ref('0 9 * * 1-5')
const now = ref(new Date())
let clockTimer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  clockTimer = setInterval(() => (now.value = new Date()), CLOCK_INTERVAL_MS)
})

onBeforeUnmount(() => {
  if (clockTimer !== undefined) clearInterval(clockTimer)
})

const parsed = computed<{ ok: true; value: ParsedCron } | { ok: false; error: string }>(() => {
  try {
    return { ok: true, value: parseCron(expression.value) }
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid cron expression.' }
  }
})

const description = computed(() => (parsed.value.ok ? describeCron(parsed.value.value) : ''))

const fieldRows = computed(() => {
  if (!parsed.value.ok) return []
  return Object.values(parsed.value.value.fields).map((field) => ({
    id: field.id,
    label: field.label,
    expression: field.expression,
    values: describeFieldValues(field),
  }))
})

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
const runFormatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeStyle: 'short' })

const nextRuns = computed(() => {
  if (!parsed.value.ok) return []
  return getNextRuns(parsed.value.value, now.value, NEXT_RUN_COUNT).map((date) => ({
    key: date.getTime(),
    text: runFormatter.format(date),
    iso: date.toISOString(),
  }))
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div class="flex flex-col gap-2">
        <label :for="inputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">Cron expression</label>
        <div class="flex items-center gap-2">
          <input
            :id="inputId"
            v-model="expression"
            type="text"
            spellcheck="false"
            autocomplete="off"
            placeholder="*/15 9-17 * * 1-5"
            :aria-invalid="!parsed.ok"
            :aria-describedby="!parsed.ok ? errorId : undefined"
            :class="[
              'h-11 min-w-0 flex-1 rounded-md border bg-white px-3.5 font-mono text-base text-stone-900 placeholder:text-stone-400 focus:ring-3 focus:outline-none dark:bg-stone-950 dark:text-stone-100',
              parsed.ok
                ? 'border-stone-300 focus:border-accent-600 focus:ring-accent-500/15 dark:border-stone-700 dark:focus:border-accent-400'
                : 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15',
            ]"
          />
          <CopyButton :text="expression.trim()" size="md" />
        </div>
        <p class="font-mono text-xs text-stone-500 dark:text-stone-400">minute · hour · day of month · month · day of week</p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="preset in PRESETS"
            :key="preset.expression"
            type="button"
            class="h-8 rounded-md border border-stone-300 px-2.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-400"
            @click="expression = preset.expression"
          >
            {{ preset.label }}
          </button>
        </div>
      </div>

      <div
        v-if="!parsed.ok"
        :id="errorId"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ parsed.error }}
      </div>

      <template v-else>
        <p class="font-display text-xl leading-snug font-semibold text-stone-950 sm:text-2xl dark:text-white" aria-live="polite">
          {{ description }}
        </p>

        <div class="grid grid-cols-1 gap-6 border-t border-stone-300/80 pt-5 lg:grid-cols-2 dark:border-stone-800">
          <section class="flex flex-col gap-2">
            <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Field breakdown
            </h2>
            <dl class="divide-y divide-stone-300/80 dark:divide-stone-800">
              <div v-for="row in fieldRows" :key="row.id" class="grid grid-cols-[5rem_5rem_1fr] items-baseline gap-3 py-2">
                <dt class="text-sm text-stone-600 dark:text-stone-400">{{ row.label }}</dt>
                <dd class="font-mono text-sm text-accent-700 dark:text-accent-400">{{ row.expression }}</dd>
                <dd class="min-w-0 font-mono text-xs break-words text-stone-800 dark:text-stone-200">{{ row.values }}</dd>
              </div>
            </dl>
          </section>

          <section class="flex flex-col gap-2">
            <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Next runs
            </h2>
            <ol v-if="nextRuns.length" class="divide-y divide-stone-300/80 dark:divide-stone-800">
              <li v-for="(run, index) in nextRuns" :key="run.key" class="flex items-baseline gap-3 py-2">
                <span class="w-5 shrink-0 font-mono text-xs text-stone-400 dark:text-stone-500">{{ index + 1 }}</span>
                <time :datetime="run.iso" class="text-sm text-stone-900 dark:text-stone-100">{{ run.text }}</time>
              </li>
            </ol>
            <p
              v-else
              class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
            >
              This expression will never run, for example because the date doesn't exist in the selected month.
            </p>
            <p class="text-xs text-stone-500 dark:text-stone-400">Time zone: {{ timeZone }}</p>
          </section>
        </div>
      </template>
    </div>
  </ToolLayout>
</template>
