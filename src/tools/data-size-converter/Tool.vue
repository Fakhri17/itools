<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  DATA_UNITS,
  convertDataSize,
  formatDataValue,
  formatReadable,
  getDataUnit,
  toPlainNumber,
  type DataUnitGroup,
} from '@/lib/dataSize'
import meta from './meta'

const GROUPS: readonly { id: DataUnitGroup; label: string }[] = [
  { id: 'decimal', label: 'Decimal (SI, 1 KB = 1,000 B)' },
  { id: 'binary', label: 'Binary (IEC, 1 KiB = 1,024 B)' },
  { id: 'bit', label: 'Bit' },
]

const valueId = useId()
const unitId = useId()
const errorId = useId()

const value = ref<number | string>(1)
const unit = ref('gb')

const numericValue = computed(() => {
  if (value.value === '') return null
  const parsed = Number(value.value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
})
const invalid = computed(() => value.value !== '' && numericValue.value === null)

const groups = computed(() => {
  const current = numericValue.value
  if (current === null) return []
  return GROUPS.map((group) => ({
    ...group,
    items: DATA_UNITS.filter((item) => item.group === group.id).map((item) => {
      const converted = convertDataSize(current, unit.value, item.id)
      return {
        id: item.id,
        label: item.label,
        name: item.name,
        display: formatDataValue(converted),
        plain: toPlainNumber(converted),
        active: item.id === unit.value,
      }
    }),
  }))
})

const readable = computed(() => {
  const current = numericValue.value
  const selected = getDataUnit(unit.value)
  if (current === null || !selected) return null
  const bytes = current * selected.bytes
  return { decimal: formatReadable(bytes, 'decimal'), binary: formatReadable(bytes, 'binary') }
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-end gap-3">
        <div class="flex flex-col gap-1.5">
          <label :for="valueId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">Value</label>
          <input
            :id="valueId"
            v-model.number="value"
            type="number"
            min="0"
            step="any"
            inputmode="decimal"
            :aria-invalid="invalid"
            :aria-describedby="invalid ? errorId : undefined"
            :class="[
              'h-11 w-48 rounded-md border bg-white px-3.5 font-mono text-base text-stone-900 focus:ring-3 focus:outline-none dark:bg-stone-950 dark:text-stone-100',
              invalid
                ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15'
                : 'border-stone-300 focus:border-accent-600 focus:ring-accent-500/15 dark:border-stone-700 dark:focus:border-accent-400',
            ]"
          />
        </div>
        <div class="flex flex-col gap-1.5">
          <label :for="unitId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">Unit</label>
          <select
            :id="unitId"
            v-model="unit"
            class="h-11 rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          >
            <optgroup v-for="group in GROUPS" :key="group.id" :label="group.label">
              <option v-for="item in DATA_UNITS.filter((entry) => entry.group === group.id)" :key="item.id" :value="item.id">
                {{ item.label }} ({{ item.name }})
              </option>
            </optgroup>
          </select>
        </div>
      </div>

      <p v-if="invalid" :id="errorId" role="alert" class="-mt-3 text-xs text-rose-700 dark:text-rose-400">
        Value must be a number greater than or equal to 0.
      </p>
      <p v-else-if="readable" class="-mt-3 font-mono text-sm text-stone-600 dark:text-stone-400">
        ≈ {{ readable.decimal }} · {{ readable.binary }}
      </p>

      <div v-if="groups.length" class="grid grid-cols-1 gap-6 border-t border-stone-300/80 pt-5 lg:grid-cols-3 dark:border-stone-800">
        <section v-for="group in groups" :key="group.id" class="flex flex-col gap-2">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            {{ group.label }}
          </h2>
          <dl class="divide-y divide-stone-300/80 dark:divide-stone-800">
            <div v-for="item in group.items" :key="item.id" class="flex items-center gap-3 py-2">
              <dt
                :class="[
                  'w-12 shrink-0 font-mono text-xs',
                  item.active ? 'font-semibold text-accent-700 dark:text-accent-400' : 'text-stone-500 dark:text-stone-400',
                ]"
                :title="item.name"
              >
                {{ item.label }}
              </dt>
              <dd class="min-w-0 flex-1 truncate font-mono text-sm tabular-nums text-stone-900 dark:text-stone-100">
                {{ item.display }}
              </dd>
              <CopyButton :text="item.plain" />
            </div>
          </dl>
        </section>
      </div>

      <p class="text-xs text-stone-500 dark:text-stone-400">
        Storage manufacturers use decimal units (1 GB = 1,000,000,000 bytes), while Windows shows
        binary units labeled as GB. That's why a 1 TB hard drive shows up as about 931 GB.
      </p>
    </div>
  </ToolLayout>
</template>
