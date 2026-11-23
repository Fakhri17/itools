<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import { debounce } from '@/lib/debounce'
import {
  REGISTERED_CLAIMS,
  TIME_CLAIMS,
  decodeJwt,
  getNumericDate,
  getTokenValidity,
  isHmacAlgorithm,
  isSupportedAlgorithm,
  verifyJwtSignature,
  type DecodedJwt,
  type SecretEncoding,
  type TimeClaimName,
} from '@/lib/jwt'
import { formatDateTime, formatRelativeTime } from '@/lib/timestamp'
import meta from './meta'

type DecodeResult = { ok: true; value: DecodedJwt } | { ok: false; error: string }

type VerifyState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'valid' }
  | { status: 'invalid' }
  | { status: 'error'; message: string }

interface StatusBox {
  tone: 'emerald' | 'rose' | 'amber' | 'stone'
  icon: string
  text: string
}

const SAMPLE_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkJ1ZGkgU2FudG9zbyIsInJvbGUiOiJhZG1pbiIsImlzcyI6Iml0b29scyIsImlhdCI6MTc2Mzg1NjAwMCwiZXhwIjo0MTAyNDQ0ODAwfQ.iMztg_KWPxa3T7vg-AFsCINNiFI5LPTZVL3W5yfwFVQ'
const SAMPLE_SECRET = 'rahasia-itools'
const VERIFY_DELAY_MS = 250

const TONE_CLASS: Record<StatusBox['tone'], string> = {
  emerald:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300',
  rose: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300',
  amber:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300',
  stone:
    'border-stone-200 bg-stone-50 text-stone-600 dark:border-stone-800 dark:bg-stone-950/60 dark:text-stone-400',
}

const secretInputId = useId()

const tokenInput = ref('')
const secret = ref('')
const secretEncoding = ref<SecretEncoding>('utf8')
const publicKey = ref('')
const showSecret = ref(false)
const now = ref(Date.now())
const verifyState = ref<VerifyState>({ status: 'idle' })

const clock = setInterval(() => {
  now.value = Date.now()
}, 1000)

const decodeResult = computed<DecodeResult | null>(() => {
  if (!tokenInput.value.trim()) return null
  try {
    return { ok: true, value: decodeJwt(tokenInput.value) }
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : 'Token tidak valid.' }
  }
})

const decoded = computed(() => (decodeResult.value?.ok ? decodeResult.value.value : null))
const decodeError = computed(() =>
  decodeResult.value && !decodeResult.value.ok ? decodeResult.value.error : '',
)

const headerJson = computed(() => (decoded.value ? JSON.stringify(decoded.value.header, null, 2) : ''))
const payloadJson = computed(() =>
  decoded.value ? JSON.stringify(decoded.value.payload, null, 2) : '',
)

const rawAlgorithm = computed(() => decoded.value?.header.alg)
const algorithmLabel = computed(() =>
  typeof rawAlgorithm.value === 'string' ? rawAlgorithm.value : '—',
)
const supportedAlgorithm = computed(() =>
  isSupportedAlgorithm(rawAlgorithm.value) ? rawAlgorithm.value : null,
)
const usesHmac = computed(
  () => supportedAlgorithm.value !== null && isHmacAlgorithm(supportedAlgorithm.value),
)
const isUnsigned = computed(
  () => typeof rawAlgorithm.value === 'string' && rawAlgorithm.value.toLowerCase() === 'none',
)
const tokenType = computed(() => {
  const typ = decoded.value?.header.typ
  return typeof typ === 'string' ? typ : null
})

const validityBox = computed<StatusBox | null>(() => {
  if (!decoded.value) return null
  const validity = getTokenValidity(decoded.value.payload, now.value)

  switch (validity.state) {
    case 'expired':
      return {
        tone: 'rose',
        icon: 'bi-x-circle',
        text: `Token sudah kedaluwarsa ${formatRelativeTime(validity.atMs, now.value)}.`,
      }
    case 'not-yet-valid':
      return {
        tone: 'amber',
        icon: 'bi-hourglass-split',
        text: `Token belum aktif, mulai berlaku ${formatRelativeTime(validity.atMs, now.value)}.`,
      }
    case 'valid':
      return validity.untilMs === null
        ? { tone: 'amber', icon: 'bi-infinity', text: 'Token tidak punya klaim exp, jadi tidak pernah kedaluwarsa.' }
        : {
            tone: 'emerald',
            icon: 'bi-check-circle',
            text: `Token masih berlaku, kedaluwarsa ${formatRelativeTime(validity.untilMs, now.value)}.`,
          }
  }
})

function formatClaimValue(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) return value.join(', ')
  return JSON.stringify(value)
}

function isTimeClaim(name: string): name is TimeClaimName {
  return (TIME_CLAIMS as readonly string[]).includes(name)
}

const claimRows = computed(() => {
  if (!decoded.value) return []
  const payload = decoded.value.payload

  return Object.keys(REGISTERED_CLAIMS)
    .filter((name) => name in payload)
    .map((name) => {
      const ms = isTimeClaim(name) ? getNumericDate(payload, name) : null
      return {
        name,
        description: REGISTERED_CLAIMS[name] ?? '',
        value: formatClaimValue(payload[name]),
        date: ms === null ? null : formatDateTime(ms),
        relative: ms === null ? null : formatRelativeTime(ms, now.value),
      }
    })
})

let verifyRequest = 0

async function runVerification(): Promise<void> {
  const request = ++verifyRequest
  const current = decoded.value
  const alg = supportedAlgorithm.value
  const key = usesHmac.value ? secret.value : publicKey.value

  if (!current || !alg || !key.trim()) {
    verifyState.value = { status: 'idle' }
    return
  }

  verifyState.value = { status: 'checking' }
  try {
    const valid = await verifyJwtSignature(current, alg, key, secretEncoding.value)
    if (request === verifyRequest) verifyState.value = { status: valid ? 'valid' : 'invalid' }
  } catch (err: unknown) {
    if (request !== verifyRequest) return
    verifyState.value = {
      status: 'error',
      message: err instanceof Error ? err.message : 'Gagal memverifikasi signature.',
    }
  }
}

const scheduleVerification = debounce(() => void runVerification(), VERIFY_DELAY_MS)

watch([decoded, secret, secretEncoding, publicKey], () => {
  scheduleVerification()
})

const verifyBox = computed<StatusBox | null>(() => {
  if (!decoded.value) return null
  if (isUnsigned.value) {
    return {
      tone: 'amber',
      icon: 'bi-exclamation-triangle',
      text: 'Token tidak ditandatangani (alg: none). Isinya bisa diubah siapa saja, jangan dipercaya.',
    }
  }
  if (!supportedAlgorithm.value) {
    return {
      tone: 'amber',
      icon: 'bi-exclamation-triangle',
      text: `Algoritma ${algorithmLabel.value} belum didukung untuk verifikasi.`,
    }
  }

  const keyName = usesHmac.value ? 'secret' : 'public key'
  switch (verifyState.value.status) {
    case 'idle':
      return { tone: 'stone', icon: 'bi-shield', text: `Masukkan ${keyName} untuk memverifikasi signature.` }
    case 'checking':
      return { tone: 'stone', icon: 'bi-arrow-repeat', text: 'Memverifikasi signature...' }
    case 'valid':
      return {
        tone: 'emerald',
        icon: 'bi-shield-check',
        text: `Signature valid. Token ditandatangani dengan ${keyName} ini dan isinya tidak diubah.`,
      }
    case 'invalid':
      return {
        tone: 'rose',
        icon: 'bi-shield-x',
        text: `Signature tidak valid. ${usesHmac.value ? 'Secret' : 'Public key'} salah atau isi token sudah diubah.`,
      }
    case 'error':
      return { tone: 'rose', icon: 'bi-exclamation-octagon', text: verifyState.value.message }
  }
})

function loadSample(): void {
  tokenInput.value = SAMPLE_TOKEN
  secret.value = SAMPLE_SECRET
  secretEncoding.value = 'utf8'
}

onBeforeUnmount(() => {
  clearInterval(clock)
  scheduleVerification.cancel()
  verifyRequest += 1
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center gap-2">
        <span
          v-if="decoded"
          class="inline-flex h-7 items-center rounded-md border border-stone-300 px-2.5 font-mono text-xs text-stone-700 dark:border-stone-700 dark:text-stone-300"
        >
          alg: {{ algorithmLabel }}
        </span>
        <span
          v-if="tokenType"
          class="inline-flex h-7 items-center rounded-md border border-stone-300 px-2.5 font-mono text-xs text-stone-700 dark:border-stone-700 dark:text-stone-300"
        >
          typ: {{ tokenType }}
        </span>
        <button
          type="button"
          class="ml-auto rounded-md px-2.5 py-1.5 text-xs font-medium text-accent-600 hover:bg-accent-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-accent-400 dark:hover:bg-accent-950/50"
          @click="loadSample"
        >
          Isi contoh
        </button>
      </div>

      <div
        v-if="decodeError"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ decodeError }}
      </div>

      <div
        v-else-if="validityBox"
        :class="['flex items-start gap-2.5 rounded-md border px-4 py-3 text-sm', TONE_CLASS[validityBox.tone]]"
      >
        <i :class="['bi mt-0.5 leading-none', validityBox.icon]" aria-hidden="true" />
        <span>{{ validityBox.text }}</span>
      </div>

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div class="flex flex-col gap-4">
          <CodeArea
            v-model="tokenInput"
            label="Token JWT"
            placeholder="Tempel token JWT di sini (boleh diawali Bearer)..."
            :rows="9"
            :error="Boolean(decodeError)"
          />

          <div v-if="decoded" class="flex flex-col gap-2">
            <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Struktur token
            </h2>
            <p
              class="rounded-md border border-stone-200 bg-stone-50 p-3.5 font-mono text-[13px] leading-relaxed break-all dark:border-stone-800 dark:bg-stone-950/60"
            >
              <span class="text-accent-700 dark:text-accent-400">{{ decoded.parts[0] }}</span>
              <span class="text-stone-400">.</span>
              <span class="text-emerald-700 dark:text-emerald-400">{{ decoded.parts[1] }}</span>
              <span class="text-stone-400">.</span>
              <span class="text-stone-500 dark:text-stone-400">{{ decoded.parts[2] || '(tanpa signature)' }}</span>
            </p>
            <ul class="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-stone-500 dark:text-stone-400">
              <li class="flex items-center gap-1.5">
                <span class="size-2 rounded-sm bg-accent-600 dark:bg-accent-400" aria-hidden="true" />Header
              </li>
              <li class="flex items-center gap-1.5">
                <span class="size-2 rounded-sm bg-emerald-600 dark:bg-emerald-400" aria-hidden="true" />Payload
              </li>
              <li class="flex items-center gap-1.5">
                <span class="size-2 rounded-sm bg-stone-400" aria-hidden="true" />Signature
              </li>
            </ul>
          </div>
        </div>

        <div class="flex flex-col gap-4">
          <CodeArea
            :model-value="headerJson"
            label="Header"
            placeholder="Header hasil decode akan muncul di sini..."
            :rows="5"
            readonly
          />
          <CodeArea
            :model-value="payloadJson"
            label="Payload"
            placeholder="Payload hasil decode akan muncul di sini..."
            :rows="11"
            readonly
          />
        </div>
      </div>

      <section v-if="claimRows.length > 0" class="flex flex-col gap-2">
        <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Klaim standar
        </h2>
        <div class="overflow-x-auto">
          <table class="w-full min-w-lg text-left text-sm">
            <thead>
              <tr class="border-b border-stone-300/80 text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
                <th scope="col" class="py-2 pr-4 font-medium">Klaim</th>
                <th scope="col" class="py-2 pr-4 font-medium">Nilai</th>
                <th scope="col" class="py-2 font-medium">Keterangan</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-300/80 dark:divide-stone-800">
              <tr v-for="row in claimRows" :key="row.name" class="align-top">
                <th scope="row" class="py-2.5 pr-4 font-mono font-medium text-stone-900 dark:text-stone-100">
                  {{ row.name }}
                </th>
                <td class="py-2.5 pr-4">
                  <span class="font-mono break-all text-stone-800 dark:text-stone-200">{{ row.value }}</span>
                  <template v-if="row.date">
                    <span class="mt-0.5 block text-xs text-stone-600 dark:text-stone-400">{{ row.date }}</span>
                    <span class="block font-mono text-xs text-stone-500 dark:text-stone-500">{{ row.relative }}</span>
                  </template>
                </td>
                <td class="py-2.5 text-stone-600 dark:text-stone-400">{{ row.description }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="decoded" class="flex flex-col gap-3 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Verifikasi signature
        </h2>

        <div v-if="supportedAlgorithm && usesHmac" class="flex flex-col gap-3">
          <div class="flex flex-col gap-2">
            <label :for="secretInputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
              Secret ({{ supportedAlgorithm }})
            </label>
            <div class="flex gap-2">
              <input
                :id="secretInputId"
                v-model="secret"
                :type="showSecret ? 'text' : 'password'"
                autocomplete="off"
                spellcheck="false"
                placeholder="Masukkan secret yang dipakai untuk menandatangani token"
                class="min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 placeholder:font-sans placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-accent-400"
              />
              <button
                type="button"
                :aria-pressed="showSecret"
                :aria-label="showSecret ? 'Sembunyikan secret' : 'Tampilkan secret'"
                class="inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-stone-300 text-stone-700 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-400"
                @click="showSecret = !showSecret"
              >
                <i :class="['bi leading-none', showSecret ? 'bi-eye-slash' : 'bi-eye']" aria-hidden="true" />
              </button>
            </div>
          </div>

          <fieldset class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-stone-700 dark:text-stone-300">
            <legend class="sr-only">Format secret</legend>
            <label class="flex items-center gap-2">
              <input
                v-model="secretEncoding"
                type="radio"
                name="jwt-secret-encoding"
                value="utf8"
                class="h-4 w-4 border-stone-300 text-accent-600 focus:ring-accent-500"
              />
              <span>Teks biasa (UTF-8)</span>
            </label>
            <label class="flex items-center gap-2">
              <input
                v-model="secretEncoding"
                type="radio"
                name="jwt-secret-encoding"
                value="base64"
                class="h-4 w-4 border-stone-300 text-accent-600 focus:ring-accent-500"
              />
              <span>Secret dalam Base64</span>
            </label>
          </fieldset>
        </div>

        <CodeArea
          v-else-if="supportedAlgorithm"
          v-model="publicKey"
          :label="`Public key ${supportedAlgorithm} (PEM atau JWK)`"
          placeholder="-----BEGIN PUBLIC KEY-----&#10;...&#10;-----END PUBLIC KEY-----&#10;&#10;atau JWK / JWKS dalam format JSON"
          :rows="7"
          :show-copy="false"
        />

        <div
          v-if="verifyBox"
          role="status"
          aria-live="polite"
          :class="['flex items-start gap-2.5 rounded-md border px-4 py-3 text-sm', TONE_CLASS[verifyBox.tone]]"
        >
          <i :class="['bi mt-0.5 leading-none', verifyBox.icon]" aria-hidden="true" />
          <span>{{ verifyBox.text }}</span>
        </div>

        <p class="text-xs text-stone-500 dark:text-stone-400">
          Token, secret, dan key diproses langsung di browser dan tidak dikirim ke mana pun.
        </p>
      </section>
    </div>
  </ToolLayout>
</template>
