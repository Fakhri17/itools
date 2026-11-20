<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div
    class="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900"
  >
    <p class="text-5xl font-bold text-indigo-600 dark:text-indigo-400">404</p>
    <h1 class="mt-3 text-xl font-bold text-slate-900 dark:text-white">Halaman tidak ditemukan</h1>
    <p class="mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
      Tool atau halaman yang kamu cari tidak tersedia atau mungkin sudah dipindahkan.
    </p>
    <RouterLink
      to="/"
      class="mt-6 inline-flex rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
    >
      Kembali ke Beranda
    </RouterLink>
  </div>
</template>
