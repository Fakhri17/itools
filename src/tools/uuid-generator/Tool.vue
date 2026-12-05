<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  MAX_UUID_COUNT,
  MIN_UUID_COUNT,
  formatUuid,
  generateUuids,
  isValidUuidCount,
} from '@/lib/uuid'
import meta from './meta'

const DEFAULT_COUNT = 5

const count = ref<number | string>(DEFAULT_COUNT)
const uppercase = ref(false)
const hyphens = ref(true)
const uuids = ref<string[]>(generateUuids(DEFAULT_COUNT))

const countError = computed(() =>
  isValidUuidCount(count.value)
    ? ''
    : `Count must be a whole number from ${MIN_UUID_COUNT} to ${MAX_UUID_COUNT}.`,
)

const joinedUuids = computed(() =>
  uuids.value
    .map((uuid) => formatUuid(uuid, { uppercase: uppercase.value, hyphens: hyphens.value }))
    .join('\n'),
)

function regenerate(): void {
  uuids.value = generateUuids(uuids.value.length)
}

function resizeTo(target: number): void {
  const current = uuids.value.length
  if (target < current) {
    uuids.value = uuids.value.slice(0, target)
  } else if (target > current) {
    uuids.value = [...uuids.value, ...generateUuids(target - current)]
  }
}

function normalizeCount(): void {
  if (!isValidUuidCount(count.value)) {
    count.value = uuids.value.length
  }
}

watch(count, (value) => {
  if (isValidUuidCount(value)) resizeTo(value)
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-end gap-4">
        <label class="flex flex-col gap-1.5 text-sm font-medium text-stone-700 dark:text-stone-200">
          <span>Count (1–100)</span>
          <input
            v-model.number="count"
            type="number"
            :min="MIN_UUID_COUNT"
            :max="MAX_UUID_COUNT"
            step="1"
            :aria-invalid="Boolean(countError)"
            :aria-describedby="countError ? 'uuid-count-error' : undefined"
            :class="[
              'w-28 rounded-md border bg-white px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 dark:bg-stone-950 dark:text-stone-100',
              countError
                ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20'
                : 'border-stone-200 focus:border-accent-500 focus:ring-accent-500/20 dark:border-stone-700',
            ]"
            @blur="normalizeCount"
          />
        </label>

        <label class="flex items-center gap-2 py-2 text-sm text-stone-700 dark:text-stone-300">
          <input
            v-model="uppercase"
            type="checkbox"
            class="h-4 w-4 rounded border-stone-300 text-accent-600 focus:ring-accent-500"
          />
          <span>Uppercase</span>
        </label>

        <label class="flex items-center gap-2 py-2 text-sm text-stone-700 dark:text-stone-300">
          <input
            v-model="hyphens"
            type="checkbox"
            class="h-4 w-4 rounded border-stone-300 text-accent-600 focus:ring-accent-500"
          />
          <span>With hyphens (-)</span>
        </label>

        <div class="ml-auto flex items-center gap-2">
          <CopyButton :text="joinedUuids" label="Copy All" size="md" />
          <button
            type="button"
            class="rounded-md bg-accent-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            @click="regenerate"
          >
            Regenerate
          </button>
        </div>
      </div>

      <p
        v-if="countError"
        id="uuid-count-error"
        role="alert"
        class="-mt-2 text-sm text-rose-700 dark:text-rose-300"
      >
        {{ countError }} Still showing {{ uuids.length }} UUIDs below.
      </p>

      <CodeArea
        :model-value="joinedUuids"
        label="UUID v4 Results"
        :rows="Math.min(12, Math.max(4, uuids.length))"
        readonly
        :show-clear="false"
        download-filename="uuids.txt"
      />
    </div>
  </ToolLayout>
</template>
