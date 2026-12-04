<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import { formatDataValue, toPlainNumber } from '@/lib/dataSize'
import {
  UNIT_CATEGORIES,
  convertUnit,
  getUnitCategory,
  isBelowMinimum,
  type UnitCategoryId,
} from '@/lib/unitConverter'
import meta from './meta'

const valueId = useId()
const unitId = useId()
const errorId = useId()

const categoryId = ref<UnitCategoryId>('length')
const value = ref<number | string>(1)
const unit = ref('m')

const category = computed(() => getUnitCategory(categoryId.value) ?? UNIT_CATEGORIES[0])

watch(categoryId, () => {
  if (category.value) unit.value = category.value.defaultUnit
})

const numericValue = computed(() => {
  if (value.value === '') return null
  const parsed = Number(value.value)
  return Number.isFinite(parsed) ? parsed : null
})

const errorMessage = computed(() => {
  if (value.value === '') return ''
  const current = numericValue.value
  if (current === null) return 'Value must be a number.'
  if (category.value && isBelowMinimum(current, category.value, unit.value)) {
    return category.value.minBase < 0
      ? 'Temperature cannot be lower than absolute zero (−273.15 °C).'
      : 'Value cannot be negative.'
  }
  return ''
})

const results = computed(() => {
  const current = numericValue.value
  const selected = category.value
  if (current === null || errorMessage.value || !selected) return []
  return selected.units.map((item) => {
    const converted = convertUnit(current, selected, unit.value, item.id)
    return {
      id: item.id,
      label: item.label,
      name: item.name,
      display: formatDataValue(converted),
      plain: toPlainNumber(converted),
      active: item.id === unit.value,
    }
  })
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div
        role="group"
        aria-label="Unit type"
        class="inline-flex flex-wrap self-start rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
      >
        <button
          v-for="item in UNIT_CATEGORIES"
          :key="item.id"
          type="button"
          :aria-pressed="categoryId === item.id"
          :class="[
            'rounded-md px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
            categoryId === item.id
              ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
              : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
          ]"
          @click="categoryId = item.id"
        >
          {{ item.name }}
        </button>
      </div>

      <div class="flex flex-wrap items-end gap-3">
        <div class="flex flex-col gap-1.5">
          <label :for="valueId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">Value</label>
          <input
            :id="valueId"
            v-model.number="value"
            type="number"
            step="any"
            inputmode="decimal"
            :aria-invalid="!!errorMessage"
            :aria-describedby="errorMessage ? errorId : undefined"
            :class="[
              'h-11 w-48 rounded-md border bg-white px-3.5 font-mono text-base text-stone-900 focus:ring-3 focus:outline-none dark:bg-stone-950 dark:text-stone-100',
              errorMessage
                ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15'
                : 'border-stone-300 focus:border-accent-600 focus:ring-accent-500/15 dark:border-stone-700 dark:focus:border-accent-400',
            ]"
          />
        </div>
        <div class="flex flex-col gap-1.5">
          <label :for="unitId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">From unit</label>
          <select
            :id="unitId"
            v-model="unit"
            class="h-11 rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          >
            <option v-for="item in category?.units ?? []" :key="item.id" :value="item.id">
              {{ item.name }} ({{ item.label }})
            </option>
          </select>
        </div>
      </div>

      <p v-if="errorMessage" :id="errorId" role="alert" class="-mt-3 text-xs text-rose-700 dark:text-rose-400">
        {{ errorMessage }}
      </p>

      <section v-if="results.length" class="flex flex-col gap-2 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Conversions
        </h2>
        <dl class="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
          <div
            v-for="item in results"
            :key="item.id"
            class="flex items-center gap-3 border-b border-stone-300/80 py-2 dark:border-stone-800"
          >
            <dt class="w-36 shrink-0 sm:w-44">
              <span
                :class="[
                  'block truncate text-sm',
                  item.active ? 'font-semibold text-accent-700 dark:text-accent-400' : 'text-stone-700 dark:text-stone-300',
                ]"
              >
                {{ item.name }}
              </span>
              <span class="font-mono text-xs text-stone-500 dark:text-stone-400">{{ item.label }}</span>
            </dt>
            <dd class="min-w-0 flex-1 truncate font-mono text-sm tabular-nums text-stone-900 dark:text-stone-100">
              {{ item.display }}
            </dd>
            <CopyButton :text="item.plain" />
          </div>
        </dl>
      </section>

      <p v-if="category?.note" class="text-xs text-stone-500 dark:text-stone-400">{{ category.note }}</p>
    </div>
  </ToolLayout>
</template>
