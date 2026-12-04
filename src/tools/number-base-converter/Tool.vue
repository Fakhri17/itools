<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import { MAX_BASE, MIN_BASE, bitLength, formatInteger, isValidBase, parseInteger } from '@/lib/numberBase'
import meta from './meta'

const PRESET_BASES: readonly { base: number; label: string }[] = [
  { base: 2, label: 'Binary' },
  { base: 8, label: 'Octal' },
  { base: 10, label: 'Decimal' },
  { base: 16, label: 'Hexadecimal' },
]

const valueId = useId()
const inputBaseId = useId()
const outputBaseId = useId()
const uppercaseId = useId()
const errorId = useId()

const value = ref('255')
const inputBase = ref<number | string>(10)
const outputBase = ref<number | string>(36)
const uppercase = ref(true)

const inputBaseValue = computed(() => Number(inputBase.value))
const outputBaseValue = computed(() => Number(outputBase.value))
const inputBaseValid = computed(() => isValidBase(inputBaseValue.value))
const outputBaseValid = computed(() => isValidBase(outputBaseValue.value))
const baseError = `Base must be an integer from ${MIN_BASE} to ${MAX_BASE}.`

const parsed = computed<{ ok: true; value: bigint } | { ok: false; error: string } | null>(() => {
  if (!value.value.trim()) return null
  if (!inputBaseValid.value) return { ok: false, error: baseError }
  try {
    return { ok: true, value: parseInteger(value.value, inputBaseValue.value) }
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid number.' }
  }
})

const results = computed(() => {
  const current = parsed.value
  if (!current?.ok) return []
  const items = PRESET_BASES.map(({ base, label }) => ({
    key: String(base),
    label: `${label} (${base})`,
    value: formatInteger(current.value, base, uppercase.value),
  }))
  if (outputBaseValid.value && !PRESET_BASES.some(({ base }) => base === outputBaseValue.value)) {
    items.push({
      key: 'custom',
      label: `Base ${outputBaseValue.value}`,
      value: formatInteger(current.value, outputBaseValue.value, uppercase.value),
    })
  }
  return items
})

const bits = computed(() => (parsed.value?.ok ? bitLength(parsed.value.value) : null))

const numberInputClass = (invalid: boolean): string[] => [
  'h-9 w-20 rounded-md border bg-white px-3 font-mono text-sm text-stone-900 focus:ring-2 focus:outline-none dark:bg-stone-950 dark:text-stone-100',
  invalid
    ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20'
    : 'border-stone-200 focus:border-accent-500 focus:ring-accent-500/20 dark:border-stone-700',
]
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div class="flex flex-col gap-2">
        <label :for="valueId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">Number</label>
        <input
          :id="valueId"
          v-model="value"
          type="text"
          spellcheck="false"
          autocomplete="off"
          placeholder="Example: 255, ff, 0b1010"
          :aria-invalid="parsed?.ok === false"
          :aria-describedby="parsed?.ok === false ? errorId : undefined"
          :class="[
            'h-11 w-full rounded-md border bg-white px-3.5 font-mono text-base text-stone-900 placeholder:text-stone-400 focus:ring-3 focus:outline-none dark:bg-stone-950 dark:text-stone-100',
            parsed?.ok === false
              ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15'
              : 'border-stone-300 focus:border-accent-600 focus:ring-accent-500/15 dark:border-stone-700 dark:focus:border-accent-400',
          ]"
        />
        <p v-if="parsed?.ok === false" :id="errorId" role="alert" class="text-xs text-rose-700 dark:text-rose-400">
          {{ parsed.error }}
        </p>
        <p v-else class="text-xs text-stone-500 dark:text-stone-400">
          Supports negative numbers, 0x/0o/0b prefixes, and spaces or underscores as separators.
        </p>
      </div>

      <div class="flex flex-col gap-2">
        <span class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Input base
        </span>
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-for="preset in PRESET_BASES"
            :key="preset.base"
            type="button"
            :aria-pressed="inputBaseValue === preset.base"
            :class="[
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              inputBaseValue === preset.base
                ? 'border-accent-600 bg-accent-50 text-accent-800 dark:border-accent-400 dark:bg-accent-950/50 dark:text-accent-200'
                : 'border-stone-300 text-stone-700 hover:border-stone-900 dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-400',
            ]"
            @click="inputBase = preset.base"
          >
            {{ preset.label }}
          </button>
          <label :for="inputBaseId" class="ml-1 text-sm text-stone-700 dark:text-stone-300">Other</label>
          <input
            :id="inputBaseId"
            v-model.number="inputBase"
            type="number"
            :min="MIN_BASE"
            :max="MAX_BASE"
            step="1"
            inputmode="numeric"
            :aria-invalid="!inputBaseValid"
            :class="numberInputClass(!inputBaseValid)"
          />
        </div>
      </div>

      <section class="flex flex-col gap-2 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Results
          </h2>
          <span v-if="bits !== null" class="font-mono text-xs text-stone-500 dark:text-stone-400">
            {{ bits.toLocaleString('en-US') }} {{ bits === 1 ? 'bit' : 'bits' }}
          </span>
          <div class="flex items-center gap-2 sm:ml-auto">
            <label :for="outputBaseId" class="text-sm text-stone-700 dark:text-stone-300">Extra base</label>
            <input
              :id="outputBaseId"
              v-model.number="outputBase"
              type="number"
              :min="MIN_BASE"
              :max="MAX_BASE"
              step="1"
              inputmode="numeric"
              :aria-invalid="!outputBaseValid"
              :class="numberInputClass(!outputBaseValid)"
            />
          </div>
          <div class="flex items-center gap-2">
            <input
              :id="uppercaseId"
              v-model="uppercase"
              type="checkbox"
              class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            />
            <label :for="uppercaseId" class="text-sm text-stone-700 dark:text-stone-300">Uppercase</label>
          </div>
        </div>
        <p v-if="!outputBaseValid" class="text-xs text-rose-700 dark:text-rose-400">{{ baseError }}</p>

        <dl v-if="results.length" class="divide-y divide-stone-300/80 dark:divide-stone-800">
          <div v-for="item in results" :key="item.key" class="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:gap-4">
            <dt class="w-40 shrink-0 pt-0.5 text-sm text-stone-600 dark:text-stone-400">{{ item.label }}</dt>
            <dd class="max-h-40 min-w-0 flex-1 overflow-auto font-mono text-sm break-all text-stone-900 dark:text-stone-100">
              {{ item.value }}
            </dd>
            <CopyButton :text="item.value" class="self-start" />
          </div>
        </dl>
        <p v-else class="py-2 text-sm text-stone-500 dark:text-stone-400">
          Enter a valid number to see the results.
        </p>
      </section>
    </div>
  </ToolLayout>
</template>
