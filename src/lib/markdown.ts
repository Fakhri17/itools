function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function sanitizeUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (/^(https?:|mailto:|\/|#)/i.test(trimmed)) return trimmed
  if (!/^[a-z][a-z\d+\-.]*:/i.test(trimmed)) return trimmed
  return null
}

function renderInline(raw: string): string {
  const codePlaceholders: string[] = []
  let text = escapeHtml(raw)

  text = text.replace(/`([^`]+)`/g, (_match, code: string) => {
    const idx = codePlaceholders.length
    codePlaceholders.push(`<code>${code}</code>`)
    return `\u0000CODE${idx}\u0000`
  })

  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_match, alt: string, url: string) => {
    const safe = sanitizeUrl(url)
    if (!safe) return alt
    return `<img src="${safe}" alt="${alt}" loading="lazy" />`
  })

  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, url: string) => {
    const safe = sanitizeUrl(url)
    if (!safe) return label
    const external = /^https?:/i.test(safe)
      ? ' target="_blank" rel="noopener noreferrer"'
      : ''
    return `<a href="${safe}"${external}>${label}</a>`
  })

  text = text
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/(^|[^_\w])_([^_]+)_(?![\w])/g, '$1<em>$2</em>')

  text = text.replace(/\u0000CODE(\d+)\u0000/g, (_match, idx: string) => codePlaceholders[Number(idx)] ?? '')
  return text
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return trimmed.split('|').map((cell) => cell.trim())
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed.includes('|')) return false
  const cells = splitTableRow(trimmed)
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))
}

function isBlockStarter(line: string, nextLine: string | undefined): boolean {
  const trimmed = line.trim()
  if (!trimmed) return true
  if (/^```/.test(trimmed)) return true
  if (/^#{1,6}\s+/.test(trimmed)) return true
  if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) return true
  if (/^>\s?/.test(trimmed)) return true
  if (/^[-*+]\s+/.test(trimmed)) return true
  if (/^\d+\.\s+/.test(trimmed)) return true
  if (trimmed.includes('|') && nextLine !== undefined && isTableSeparator(nextLine)) return true
  return false
}

export function renderMarkdown(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const html: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i] ?? ''
    const trimmed = line.trim()

    if (!trimmed) {
      i += 1
      continue
    }

    const fenceMatch = trimmed.match(/^```([\w-]*)/)
    if (fenceMatch) {
      const lang = fenceMatch[1] ?? ''
      i += 1
      const codeLines: string[] = []
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '')
        i += 1
      }
      if (i < lines.length) i += 1
      const langAttr = lang ? ` class="language-${escapeHtml(lang)}"` : ''
      html.push(`<pre><code${langAttr}>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
      continue
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/)
    if (headingMatch?.[1] && headingMatch[2]) {
      const level = headingMatch[1].length
      html.push(`<h${level}>${renderInline(headingMatch[2].trim())}</h${level}>`)
      i += 1
      continue
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      html.push('<hr />')
      i += 1
      continue
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = []
      while (i < lines.length && /^>\s?/.test((lines[i] ?? '').trim())) {
        quoteLines.push((lines[i] ?? '').trim().replace(/^>\s?/, ''))
        i += 1
      }
      html.push(`<blockquote>${renderMarkdown(quoteLines.join('\n'))}</blockquote>`)
      continue
    }

    const nextLine = lines[i + 1]
    if (trimmed.includes('|') && nextLine !== undefined && isTableSeparator(nextLine)) {
      const headers = splitTableRow(trimmed)
      i += 2
      const rows: string[][] = []
      while (i < lines.length) {
        const rowLine = (lines[i] ?? '').trim()
        if (!rowLine || !rowLine.includes('|')) break
        rows.push(splitTableRow(rowLine))
        i += 1
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`
      const tbody =
        rows.length > 0
          ? `<tbody>${rows
              .map(
                (row) =>
                  `<tr>${headers
                    .map((_, col) => `<td>${renderInline(row[col] ?? '')}</td>`)
                    .join('')}</tr>`,
              )
              .join('')}</tbody>`
          : ''
      html.push(`<table>${thead}${tbody}</table>`)
      continue
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-*+]\s+/.test((lines[i] ?? '').trim())) {
        const content = (lines[i] ?? '').trim().replace(/^[-*+]\s+/, '')
        const taskMatch = content.match(/^\[( |x|X)\]\s+(.*)$/)
        if (taskMatch?.[1] !== undefined && taskMatch[2] !== undefined) {
          const checked = taskMatch[1].toLowerCase() === 'x'
          items.push(
            `<li class="md-task"><input type="checkbox" disabled${checked ? ' checked' : ''} /> <span>${renderInline(taskMatch[2])}</span></li>`,
          )
        } else {
          items.push(`<li>${renderInline(content)}</li>`)
        }
        i += 1
      }
      html.push(`<ul>${items.join('')}</ul>`)
      continue
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        const content = (lines[i] ?? '').trim().replace(/^\d+\.\s+/, '')
        items.push(`<li>${renderInline(content)}</li>`)
        i += 1
      }
      html.push(`<ol>${items.join('')}</ol>`)
      continue
    }

    const paragraphLines: string[] = [trimmed]
    i += 1
    while (i < lines.length && !isBlockStarter(lines[i] ?? '', lines[i + 1])) {
      paragraphLines.push((lines[i] ?? '').trim())
      i += 1
    }
    html.push(`<p>${renderInline(paragraphLines.join(' '))}</p>`)
  }

  return html.join('\n')
}
