<script setup lang="ts">
import { computed, useId } from 'vue'
import CopyButton from './CopyButton.vue'

const props = withDefaults(
  defineProps<{
    modelValue: string
    label?: string
    placeholder?: string
    readonly?: boolean
    rows?: number
    error?: boolean
    showClear?: boolean
    showCopy?: boolean
  }>(),
  {
    label: '',
    placeholder: '',
    readonly: false,
    rows: 8,
    error: false,
    showClear: true,
    showCopy: true,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  clear: []
}>()

const textareaId = useId()

const charCount = computed(() => props.modelValue.length)

function onInput(event: Event): void {
  const target = event.target as HTMLTextAreaElement
  emit('update:modelValue', target.value)
}

function handleClear(): void {
  emit('update:modelValue', '')
  emit('clear')
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <label
        v-if="label"
        :for="textareaId"
        class="text-sm font-semibold text-stone-800 dark:text-stone-200"
      >
        {{ label }}
      </label>
      <div class="ml-auto flex items-center gap-1.5">
        <span class="mr-1 font-mono text-xs tabular-nums text-stone-500 dark:text-stone-400">
          {{ charCount.toLocaleString('en-US') }} {{ charCount === 1 ? 'character' : 'characters' }}
        </span>
        <CopyButton v-if="showCopy" :text="modelValue" />
        <button
          v-if="showClear && !readonly"
          type="button"
          :disabled="!modelValue"
          class="inline-flex h-7 items-center rounded-md border border-stone-300 bg-white px-2.5 text-xs font-medium text-stone-800 transition-colors enabled:hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:enabled:hover:border-stone-400"
          @click="handleClear"
        >
          Clear
        </button>
      </div>
    </div>
    <textarea
      :id="textareaId"
      :value="modelValue"
      :placeholder="placeholder"
      :readonly="readonly"
      :rows="rows"
      spellcheck="false"
      :class="[
        'w-full rounded-md border p-3.5 font-mono text-[13px] leading-relaxed text-stone-900 transition placeholder:text-stone-400 focus:ring-3 focus:outline-none dark:text-stone-100 dark:placeholder:text-stone-500',
        readonly ? 'bg-stone-50 dark:bg-stone-950/50' : 'bg-white dark:bg-stone-950',
        error
          ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15'
          : 'border-stone-300 focus:border-accent-600 focus:ring-accent-500/15 dark:border-stone-700 dark:focus:border-accent-400',
      ]"
      @input="onInput"
    />
  </div>
</template>
