export type DataUriSnippetId = 'dataUri' | 'base64' | 'css' | 'html'

export interface DataUriSnippet {
  id: DataUriSnippetId
  label: string
  value: string
}

export const MAX_DATA_URI_INPUT_BYTES = 5 * 1024 * 1024

export function validateImageFile(file: File): string | null {
  if (!file.type.startsWith('image/')) return 'The file must be an image.'
  if (file.size > MAX_DATA_URI_INPUT_BYTES) return 'The image exceeds the 5 MB size limit.'
  return null
}

export function readAsDataUri(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Failed to read the file.'))
    }
    reader.onerror = () => reject(new Error('Failed to read the file.'))
    reader.readAsDataURL(file)
  })
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

export function buildDataUriSnippets(dataUri: string, altText: string): DataUriSnippet[] {
  const separator = dataUri.indexOf(',')
  const base64 = separator === -1 ? '' : dataUri.slice(separator + 1)

  return [
    { id: 'dataUri', label: 'Data URI', value: dataUri },
    { id: 'base64', label: 'Base64 only', value: base64 },
    { id: 'css', label: 'CSS', value: `background-image: url("${dataUri}");` },
    { id: 'html', label: 'HTML', value: `<img src="${dataUri}" alt="${escapeAttribute(altText)}" />` },
  ]
}
