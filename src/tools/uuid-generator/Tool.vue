<script setup lang="ts">
import { computed, ref } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import { generateUuids } from '@/lib/uuid'
import meta from './meta'

const count = ref(5)
const uppercase = ref(false)
const hyphens = ref(true)
const uuids = ref<string[]>([])

function regenerate(): void {
  uuids.value = generateUuids(count.value, {
    uppercase: uppercase.value,
    hyphens: hyphens.value,
  })
}

const joinedUuids = computed(() => uuids.value.join('\n'))

regenerate()
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-end gap-4">
        <label class="flex flex-col gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
          <span>Jumlah (1–100)</span>
          <input
            v-model.number="count"
            type="number"
            min="1"
            max="100"
            class="w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </label>

        <label class="flex items-center gap-2 py-2 text-sm text-slate-700 dark:text-slate-300">
          <input
            v-model="uppercase"
            type="checkbox"
            class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            @change="regenerate"
          />
          <span>Huruf besar</span>
        </label>

        <label class="flex items-center gap-2 py-2 text-sm text-slate-700 dark:text-slate-300">
          <input
            v-model="hyphens"
            type="checkbox"
            class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            @change="regenerate"
          />
          <span>Dengan tanda hubung (-)</span>
        </label>

        <div class="ml-auto flex items-center gap-2">
          <CopyButton :text="joinedUuids" label="Salin Semua" size="md" />
          <button
            type="button"
            class="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
            @click="regenerate"
          >
            Generate Ulang
          </button>
        </div>
      </div>

      <CodeArea
        :model-value="joinedUuids"
        label="Hasil UUID v4"
        :rows="Math.min(12, Math.max(4, uuids.length))"
        readonly
        :show-clear="false"
      />
    </div>
  </ToolLayout>
</template>
