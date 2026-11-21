<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    text: string
    label?: string
    copiedLabel?: string
    disabled?: boolean
    size?: 'sm' | 'md'
  }>(),
  {
    label: 'Salin',
    copiedLabel: 'Tersalin',
    disabled: false,
    size: 'sm',
  },
)

const copied = ref(false)
let timeoutId: ReturnType<typeof setTimeout> | undefined

async function handleCopy(): Promise<void> {
  if (props.disabled || !props.text) return

  try {
    await navigator.clipboard.writeText(props.text)
    copied.value = true
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = props.text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    copied.value = ok
  }

  if (copied.value) {
    if (timeoutId !== undefined) clearTimeout(timeoutId)
    timeoutId = setTimeout(() => {
      copied.value = false
    }, 2000)
  }
}

onBeforeUnmount(() => {
  if (timeoutId !== undefined) clearTimeout(timeoutId)
})
</script>

<template>
  <button
    type="button"
    :disabled="disabled || !text"
    :class="[
      'inline-flex items-center gap-1.5 rounded-md border font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50',
      size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-10 px-3.5 text-sm',
      copied
        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
        : 'border-stone-300 bg-white text-stone-800 enabled:hover:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:enabled:hover:border-stone-400',
    ]"
    @click="handleCopy"
  >
    <i :class="['bi shrink-0 leading-none', copied ? 'bi-check2' : 'bi-copy']" aria-hidden="true" />
    <span>{{ copied ? copiedLabel : label }}</span>
  </button>
</template>
