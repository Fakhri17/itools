<script setup lang="ts">
import { computed, ref } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import { renderMarkdown } from '@/lib/markdown'
import meta from './meta'

type ViewMode = 'split' | 'editor' | 'preview'

const VIEW_MODES: readonly { value: ViewMode; label: string }[] = [
  { value: 'split', label: 'Split' },
  { value: 'editor', label: 'Editor' },
  { value: 'preview', label: 'Preview' },
]

const SAMPLE_MARKDOWN = `# Welcome to Markdown Previewer

Write **bold**, *italic*, ~~strikethrough~~, or \`inline code\` and inspect the output in real time.

## Checklist

- [x] Runs 100% in your browser
- [x] Supports tables, code blocks, and links
- [ ] Export clean HTML when ready

## Code Example

\`\`\`ts
export function greet(name: string): string {
  return \`Hello, \${name}!\`
}
\`\`\`

| Feature | Supported |
| --- | --- |
| Headings & Lists | Yes |
| Tables & Task Lists | Yes |
| Safe HTML Escaping | Yes |

> Tip: You can also open a local \`.md\` file or drag and drop it onto the editor.
`

const markdown = ref(SAMPLE_MARKDOWN)
const viewMode = ref<ViewMode>('split')

const renderedHtml = computed(() => renderMarkdown(markdown.value))

function downloadHtml(): void {
  if (!renderedHtml.value) return
  const doc = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8" />\n<title>Markdown Export</title>\n</head>\n<body>\n${renderedHtml.value}\n</body>\n</html>\n`
  const blob = new Blob([doc], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'document.html'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Layout mode"
          class="inline-flex rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            v-for="option in VIEW_MODES"
            :key="option.value"
            type="button"
            :aria-pressed="viewMode === option.value"
            :class="[
              'rounded-md px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              viewMode === option.value
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="viewMode = option.value"
          >
            {{ option.label }}
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="rounded-md px-2.5 py-1.5 text-xs font-medium text-accent-700 hover:bg-accent-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-accent-400 dark:hover:bg-accent-950/50"
            @click="markdown = SAMPLE_MARKDOWN"
          >
            Load sample
          </button>
          <CopyButton :text="renderedHtml" label="Copy HTML" />
          <button
            type="button"
            :disabled="!renderedHtml"
            class="inline-flex h-7 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-2.5 text-xs font-medium text-stone-800 transition-colors enabled:border-accent-300 enabled:bg-accent-50 enabled:font-semibold enabled:text-accent-800 enabled:hover:border-accent-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:enabled:border-accent-800 dark:enabled:bg-accent-950/60 dark:enabled:text-accent-300"
            @click="downloadHtml"
          >
            <i class="bi bi-download leading-none" aria-hidden="true" />
            <span>Export HTML</span>
          </button>
        </div>
      </div>

      <div :class="['grid grid-cols-1 gap-5', viewMode === 'split' ? 'lg:grid-cols-2' : '']">
        <CodeArea
          v-if="viewMode !== 'preview'"
          v-model="markdown"
          label="Markdown"
          placeholder="Write Markdown or drop a .md file here..."
          :rows="18"
          allow-upload
          upload-accept=".md,.markdown,.txt,text/markdown,text/plain"
          download-filename="document.md"
          download-mime="text/markdown;charset=utf-8"
        />

        <div v-if="viewMode !== 'editor'" class="flex flex-col gap-2">
          <div class="flex h-7 items-center justify-between">
            <span class="text-sm font-semibold text-stone-800 dark:text-stone-200">Preview</span>
          </div>
          <div
            class="md-preview min-h-[24rem] overflow-x-auto rounded-md border border-stone-300 bg-stone-50 p-5 text-sm leading-relaxed text-stone-800 dark:border-stone-700 dark:bg-stone-950/50 dark:text-stone-200"
            v-html="renderedHtml || '<p class=\'text-stone-400\'>Preview will appear here...</p>'"
          />
        </div>
      </div>
    </div>
  </ToolLayout>
</template>

<style scoped>
.md-preview :deep(h1) {
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.2;
  margin-bottom: 0.75rem;
}

.md-preview :deep(h2) {
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.3;
  margin-top: 1.5rem;
  margin-bottom: 0.5rem;
  padding-bottom: 0.25rem;
  border-bottom: 1px solid rgb(214 211 209 / 0.7);
}

.md-preview :deep(h3),
.md-preview :deep(h4) {
  font-size: 1.1rem;
  font-weight: 600;
  margin-top: 1.25rem;
  margin-bottom: 0.4rem;
}

.md-preview :deep(p) {
  margin-bottom: 0.75rem;
}

.md-preview :deep(ul),
.md-preview :deep(ol) {
  margin-bottom: 0.75rem;
  padding-left: 1.4rem;
}

.md-preview :deep(ul) {
  list-style-type: disc;
}

.md-preview :deep(ol) {
  list-style-type: decimal;
}

.md-preview :deep(li) {
  margin-bottom: 0.25rem;
}

.md-preview :deep(li.md-task) {
  list-style-type: none;
  margin-left: -1.4rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.md-preview :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.85em;
  padding: 0.12rem 0.35rem;
  border-radius: 0.25rem;
  background-color: rgb(120 113 108 / 0.14);
}

.md-preview :deep(pre) {
  margin-bottom: 0.9rem;
  padding: 0.9rem 1rem;
  border-radius: 0.375rem;
  overflow-x: auto;
  background-color: #1c1917;
  color: #f4f1ea;
}

.md-preview :deep(pre code) {
  padding: 0;
  background: transparent;
  color: inherit;
  font-size: 0.82rem;
}

.md-preview :deep(blockquote) {
  margin-bottom: 0.85rem;
  padding-left: 0.9rem;
  border-left: 3px solid var(--color-accent-600);
  color: #57534e;
}

.md-preview :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0.9rem;
  font-size: 0.85rem;
}

.md-preview :deep(th),
.md-preview :deep(td) {
  border: 1px solid rgb(168 162 158 / 0.5);
  padding: 0.45rem 0.7rem;
  text-align: left;
}

.md-preview :deep(th) {
  font-weight: 600;
  background-color: rgb(120 113 108 / 0.1);
}

.md-preview :deep(a) {
  color: var(--color-accent-700);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.md-preview :deep(hr) {
  border: 0;
  border-top: 1px solid rgb(168 162 158 / 0.5);
  margin: 1.25rem 0;
}

:global(.dark) .md-preview :deep(h2) {
  border-bottom-color: rgb(68 64 60 / 0.8);
}

:global(.dark) .md-preview :deep(blockquote) {
  color: #a8a29e;
}

:global(.dark) .md-preview :deep(a) {
  color: var(--color-accent-400);
}
</style>
