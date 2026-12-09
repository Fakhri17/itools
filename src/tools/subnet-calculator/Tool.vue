<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import { calculateSubnet, isIpInSubnet, type SubnetInfo } from '@/lib/subnet'
import meta from './meta'

const PRESETS = [
  { label: '192.168.1.10 / 24', ip: '192.168.1.10', cidr: 24 },
  { label: '10.0.0.1 / 16', ip: '10.0.0.1', cidr: 16 },
  { label: '172.16.40.5 / 20', ip: '172.16.40.5', cidr: 20 },
  { label: '192.168.10.2 / 30', ip: '192.168.10.2', cidr: 30 },
  { label: '8.8.8.8 / 32', ip: '8.8.8.8', cidr: 32 },
] as const

const ipId = useId()
const cidrId = useId()
const checkIpId = useId()

const ipInput = ref('192.168.1.10')
const cidr = ref(24)
const checkIp = ref('')

function handleIpInput(event: Event): void {
  const raw = (event.target as HTMLInputElement).value
  const match = raw.match(/^([^/]+)\/(\d{1,2})$/)
  if (match?.[1] && match[2]) {
    const parsedPrefix = Number(match[2])
    if (parsedPrefix >= 0 && parsedPrefix <= 32) {
      ipInput.value = match[1].trim()
      cidr.value = parsedPrefix
      return
    }
  }
  ipInput.value = raw
}

function applyPreset(preset: (typeof PRESETS)[number]): void {
  ipInput.value = preset.ip
  cidr.value = preset.cidr
}

const calculation = computed<{ info: SubnetInfo | null; error: string }>(() => {
  try {
    return { info: calculateSubnet(ipInput.value, cidr.value), error: '' }
  } catch (err: unknown) {
    return {
      info: null,
      error: err instanceof Error ? err.message : 'Invalid IPv4 address or CIDR prefix.',
    }
  }
})

const info = computed(() => calculation.value.info)

const membership = computed<{ state: 'idle' | 'inside' | 'outside' | 'error'; message: string }>(() => {
  const target = checkIp.value.trim()
  if (!target || !info.value) return { state: 'idle', message: '' }
  try {
    const inside = isIpInSubnet(target, info.value.networkAddress, info.value.cidr)
    return inside
      ? { state: 'inside', message: `${target} is inside ${info.value.cidrNotation}.` }
      : { state: 'outside', message: `${target} is outside ${info.value.cidrNotation}.` }
  } catch (err: unknown) {
    return {
      state: 'error',
      message: err instanceof Error ? err.message : 'Enter a valid IPv4 address.',
    }
  }
})

const summaryCards = computed(() => {
  const current = info.value
  if (!current) return []
  return [
    { label: 'Network address', value: current.networkAddress },
    { label: 'Broadcast address', value: current.broadcastAddress },
    { label: 'Subnet mask', value: current.subnetMask },
    { label: 'Wildcard mask', value: current.wildcardMask },
    { label: 'First usable host', value: current.firstHost },
    { label: 'Last usable host', value: current.lastHost },
    { label: 'Usable hosts', value: current.usableHosts.toLocaleString('en-US') },
    { label: 'Total addresses', value: current.totalAddresses.toLocaleString('en-US') },
    { label: 'IP class', value: current.ipClass },
    { label: 'Scope', value: current.scope },
  ]
})

const summaryJson = computed(() => (info.value ? JSON.stringify(info.value, null, 2) : ''))
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_10rem]">
        <div class="flex flex-col gap-1.5">
          <label :for="ipId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
            IPv4 address (or CIDR)
          </label>
          <input
            :id="ipId"
            :value="ipInput"
            type="text"
            placeholder="192.168.1.10 or 192.168.1.10/24"
            spellcheck="false"
            class="rounded-md border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:focus:border-accent-400"
            @input="handleIpInput"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label :for="cidrId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
            CIDR prefix
          </label>
          <select
            :id="cidrId"
            v-model.number="cidr"
            class="rounded-md border border-stone-300 bg-white px-3 py-2.5 font-mono text-sm text-stone-900 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:focus:border-accent-400"
          >
            <option v-for="prefix in 33" :key="prefix - 1" :value="prefix - 1">
              /{{ prefix - 1 }}
            </option>
          </select>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <span class="mr-1 font-mono text-xs text-stone-500 dark:text-stone-400">Presets:</span>
        <button
          v-for="preset in PRESETS"
          :key="preset.label"
          type="button"
          class="rounded-md border border-stone-300 bg-white px-2.5 py-1 font-mono text-xs text-stone-700 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-stone-400"
          @click="applyPreset(preset)"
        >
          {{ preset.label }}
        </button>
      </div>

      <div
        v-if="calculation.error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ calculation.error }}
      </div>

      <template v-else-if="info">
        <div
          class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-950/60"
        >
          <div>
            <p class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              CIDR Network
            </p>
            <p class="mt-0.5 font-mono text-2xl font-bold text-stone-950 dark:text-white">
              {{ info.cidrNotation }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <CopyButton :text="info.cidrNotation" label="Copy CIDR" size="md" />
            <CopyButton :text="summaryJson" label="Copy JSON" size="md" />
          </div>
        </div>

        <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            v-for="item in summaryCards"
            :key="item.label"
            class="flex items-start justify-between gap-2 rounded-md border border-stone-200 p-3.5 dark:border-stone-800"
          >
            <div class="min-w-0">
              <dt class="text-xs text-stone-500 dark:text-stone-400">{{ item.label }}</dt>
              <dd class="mt-1 font-mono text-sm font-medium text-stone-900 tabular-nums dark:text-stone-100">
                {{ item.value }}
              </dd>
            </div>
            <CopyButton :text="item.value" />
          </div>
        </dl>

        <section class="flex flex-col gap-3 border-t border-stone-300/80 pt-5 dark:border-stone-800">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Binary breakdown
          </h2>
          <div class="overflow-x-auto rounded-md border border-stone-200 dark:border-stone-800">
            <table class="w-full text-left font-mono text-xs">
              <tbody class="divide-y divide-stone-200 dark:divide-stone-800">
                <tr>
                  <th class="w-32 bg-stone-50 px-3.5 py-2.5 font-medium text-stone-600 dark:bg-stone-950/60 dark:text-stone-300">
                    IP address
                  </th>
                  <td class="px-3.5 py-2.5 text-stone-900 dark:text-stone-100">{{ info.binaryIp }}</td>
                </tr>
                <tr>
                  <th class="bg-stone-50 px-3.5 py-2.5 font-medium text-stone-600 dark:bg-stone-950/60 dark:text-stone-300">
                    Subnet mask
                  </th>
                  <td class="px-3.5 py-2.5 text-stone-900 dark:text-stone-100">{{ info.binaryMask }}</td>
                </tr>
                <tr>
                  <th class="bg-stone-50 px-3.5 py-2.5 font-medium text-stone-600 dark:bg-stone-950/60 dark:text-stone-300">
                    Network
                  </th>
                  <td class="px-3.5 py-2.5 text-stone-900 dark:text-stone-100">{{ info.binaryNetwork }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="flex flex-col gap-2.5 border-t border-stone-300/80 pt-5 dark:border-stone-800">
          <label
            :for="checkIpId"
            class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400"
          >
            Check IP membership
          </label>
          <input
            :id="checkIpId"
            v-model="checkIp"
            type="text"
            placeholder="Enter another IPv4 address to test if it belongs to this subnet..."
            spellcheck="false"
            class="max-w-md rounded-md border border-stone-300 bg-white px-3.5 py-2 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:focus:border-accent-400"
          />
          <p
            v-if="membership.state !== 'idle'"
            :class="[
              'text-xs font-medium',
              membership.state === 'inside'
                ? 'text-emerald-700 dark:text-emerald-400'
                : membership.state === 'outside'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-rose-700 dark:text-rose-400',
            ]"
          >
            {{ membership.message }}
          </p>
        </section>
      </template>
    </div>
  </ToolLayout>
</template>
