<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  TIMESTAMP_UNIT_LABELS,
  formatDateTime,
  formatRelativeTime,
  getLocalTimeZone,
  parseDateTimeLocal,
  parseTimestamp,
  toDateTimeLocalValue,
  type DateTimeZone,
  type TimestampUnit,
} from '@/lib/timestamp'
import meta from './meta'

interface OutputRow {
  label: string
  value: string
  copyable: boolean
}

type ConversionResult = { ok: true; rows: OutputRow[] } | { ok: false; error: string } | null

const UNIT_OPTIONS: readonly { value: TimestampUnit | 'auto'; label: string }[] = [
  { value: 'auto', label: 'Deteksi otomatis' },
  { value: 'seconds', label: TIMESTAMP_UNIT_LABELS.seconds },
  { value: 'milliseconds', label: TIMESTAMP_UNIT_LABELS.milliseconds },
  { value: 'microseconds', label: TIMESTAMP_UNIT_LABELS.microseconds },
  { value: 'nanoseconds', label: TIMESTAMP_UNIT_LABELS.nanoseconds },
]

const INPUT_CLASS =
  'rounded-md border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:font-sans placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-accent-400 dark:scheme-dark'

const SECONDARY_BUTTON_CLASS =
  'inline-flex h-11 shrink-0 items-center rounded-md border border-stone-300 bg-white px-3.5 text-sm font-medium text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-400'

const timestampInputId = useId()
const unitSelectId = useId()
const dateInputId = useId()

const localTimeZone = getLocalTimeZone()
const now = ref(Date.now())
const timestampInput = ref(String(Math.floor(now.value / 1000)))
const unit = ref<TimestampUnit | 'auto'>('auto')
const dateInput = ref(toDateTimeLocalValue(now.value, 'local'))
const dateZone = ref<DateTimeZone>('local')

const clock = setInterval(() => {
  now.value = Date.now()
}, 1000)

function toUnixSeconds(ms: number): string {
  return String(Math.floor(ms / 1000))
}

function toUnixMilliseconds(ms: number): string {
  return String(Math.round(ms))
}

const currentRows = computed<OutputRow[]>(() => [
  { label: 'Unix (detik)', value: toUnixSeconds(now.value), copyable: true },
  { label: 'Unix (milidetik)', value: toUnixMilliseconds(now.value), copyable: true },
  { label: 'ISO 8601', value: new Date(now.value).toISOString(), copyable: true },
])

const timestampResult = computed<ConversionResult>(() => {
  if (!timestampInput.value.trim()) return null
  try {
    const { ms, unit: detectedUnit } = parseTimestamp(timestampInput.value, unit.value)
    const date = new Date(ms)
    return {
      ok: true,
      rows: [
        {
          label: 'Satuan',
          value: `${TIMESTAMP_UNIT_LABELS[detectedUnit]}${unit.value === 'auto' ? ' (terdeteksi)' : ''}`,
          copyable: false,
        },
        { label: `Waktu lokal (${localTimeZone})`, value: formatDateTime(ms), copyable: true },
        { label: 'UTC', value: formatDateTime(ms, 'UTC'), copyable: true },
        { label: 'ISO 8601', value: date.toISOString(), copyable: true },
        { label: 'RFC 2822', value: date.toUTCString(), copyable: true },
        { label: 'Relatif', value: formatRelativeTime(ms, now.value), copyable: false },
        { label: 'Unix (detik)', value: toUnixSeconds(ms), copyable: true },
        { label: 'Unix (milidetik)', value: toUnixMilliseconds(ms), copyable: true },
      ],
    }
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : 'Timestamp tidak valid.' }
  }
})

const dateResult = computed<ConversionResult>(() => {
  if (!dateInput.value) return null
  try {
    const ms = parseDateTimeLocal(dateInput.value, dateZone.value)
    return {
      ok: true,
      rows: [
        { label: 'Unix (detik)', value: toUnixSeconds(ms), copyable: true },
        { label: 'Unix (milidetik)', value: toUnixMilliseconds(ms), copyable: true },
        { label: 'ISO 8601', value: new Date(ms).toISOString(), copyable: true },
        { label: `Waktu lokal (${localTimeZone})`, value: formatDateTime(ms), copyable: true },
        { label: 'Relatif', value: formatRelativeTime(ms, now.value), copyable: false },
      ],
    }
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : 'Tanggal tidak valid.' }
  }
})

function useCurrentTimestamp(): void {
  unit.value = 'auto'
  timestampInput.value = toUnixSeconds(Date.now())
}

function useCurrentDate(): void {
  dateInput.value = toDateTimeLocalValue(Date.now(), dateZone.value)
}

onBeforeUnmount(() => {
  clearInterval(clock)
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-8">
      <section class="flex flex-col gap-3">
        <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Waktu sekarang
        </h2>
        <div
          class="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-stone-200 bg-stone-200 sm:grid-cols-3 dark:border-stone-800 dark:bg-stone-800"
        >
          <div
            v-for="row in currentRows"
            :key="row.label"
            class="flex flex-col gap-2 bg-stone-50 p-4 dark:bg-stone-950/60"
          >
            <span class="text-xs text-stone-500 dark:text-stone-400">{{ row.label }}</span>
            <span
              class="font-mono text-base font-semibold break-all text-stone-900 tabular-nums sm:text-lg dark:text-white"
            >
              {{ row.value }}
            </span>
            <CopyButton :text="row.value" class="self-start" />
          </div>
        </div>
      </section>

      <div class="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section class="flex flex-col gap-4">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Timestamp ke tanggal
          </h2>

          <div class="flex flex-col gap-2">
            <label :for="timestampInputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
              Unix timestamp
            </label>
            <div class="flex gap-2">
              <input
                :id="timestampInputId"
                v-model="timestampInput"
                type="text"
                inputmode="numeric"
                autocomplete="off"
                spellcheck="false"
                placeholder="Contoh: 1763856000"
                :aria-invalid="timestampResult?.ok === false"
                :class="['min-w-0 flex-1 font-mono', INPUT_CLASS]"
              />
              <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="useCurrentTimestamp">
                Sekarang
              </button>
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <label :for="unitSelectId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
              Satuan
            </label>
            <select :id="unitSelectId" v-model="unit" :class="INPUT_CLASS">
              <option v-for="option in UNIT_OPTIONS" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </div>

          <div
            v-if="timestampResult && !timestampResult.ok"
            role="alert"
            class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {{ timestampResult.error }}
          </div>

          <dl v-else-if="timestampResult" class="divide-y divide-stone-300/80 dark:divide-stone-800">
            <div
              v-for="row in timestampResult.rows"
              :key="row.label"
              class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-2.5"
            >
              <dt class="text-sm text-stone-600 dark:text-stone-400">{{ row.label }}</dt>
              <dd class="flex min-w-0 items-center gap-2">
                <span class="font-mono text-sm break-all text-stone-900 dark:text-stone-100">{{ row.value }}</span>
                <CopyButton v-if="row.copyable" :text="row.value" class="shrink-0" />
              </dd>
            </div>
          </dl>
        </section>

        <section class="flex flex-col gap-4">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Tanggal ke timestamp
          </h2>

          <div class="flex flex-col gap-2">
            <label :for="dateInputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
              Tanggal dan waktu
            </label>
            <div class="flex gap-2">
              <input
                :id="dateInputId"
                v-model="dateInput"
                type="datetime-local"
                step="1"
                :aria-invalid="dateResult?.ok === false"
                :class="['min-w-0 flex-1 font-mono', INPUT_CLASS]"
              />
              <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="useCurrentDate">
                Sekarang
              </button>
            </div>
          </div>

          <fieldset class="flex flex-col gap-2">
            <legend class="mb-2 text-sm font-semibold text-stone-800 dark:text-stone-200">Zona waktu input</legend>
            <div class="flex flex-wrap gap-x-5 gap-y-2 text-sm text-stone-700 dark:text-stone-300">
              <label class="flex items-center gap-2">
                <input
                  v-model="dateZone"
                  type="radio"
                  name="timestamp-date-zone"
                  value="local"
                  class="h-4 w-4 border-stone-300 text-accent-600 focus:ring-accent-500"
                />
                <span>Lokal ({{ localTimeZone }})</span>
              </label>
              <label class="flex items-center gap-2">
                <input
                  v-model="dateZone"
                  type="radio"
                  name="timestamp-date-zone"
                  value="utc"
                  class="h-4 w-4 border-stone-300 text-accent-600 focus:ring-accent-500"
                />
                <span>UTC</span>
              </label>
            </div>
          </fieldset>

          <div
            v-if="dateResult && !dateResult.ok"
            role="alert"
            class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {{ dateResult.error }}
          </div>

          <dl v-else-if="dateResult" class="divide-y divide-stone-300/80 dark:divide-stone-800">
            <div
              v-for="row in dateResult.rows"
              :key="row.label"
              class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-2.5"
            >
              <dt class="text-sm text-stone-600 dark:text-stone-400">{{ row.label }}</dt>
              <dd class="flex min-w-0 items-center gap-2">
                <span class="font-mono text-sm break-all text-stone-900 dark:text-stone-100">{{ row.value }}</span>
                <CopyButton v-if="row.copyable" :text="row.value" class="shrink-0" />
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  </ToolLayout>
</template>
