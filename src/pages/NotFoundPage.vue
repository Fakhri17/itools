<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="flex flex-col items-start gap-3 py-12 sm:py-20">
    <p
      class="font-display text-[5.5rem] leading-none font-extrabold tracking-tighter text-accent-600 sm:text-[8rem] dark:text-accent-400"
    >
      404
    </p>
    <h1 class="mt-2 text-3xl font-bold text-stone-950 sm:text-4xl dark:text-white">
      Halaman tidak ditemukan
    </h1>
    <p class="max-w-md text-[15px] leading-relaxed text-stone-600 dark:text-stone-400">
      Tool atau halaman yang kamu cari tidak tersedia atau mungkin sudah dipindahkan.
    </p>
    <RouterLink
      to="/"
      class="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-stone-950 px-4 text-sm font-medium text-white transition-colors hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-accent-400"
    >
      <i class="bi bi-arrow-left leading-none" aria-hidden="true" />
      Kembali ke Beranda
    </RouterLink>
  </div>
</template>
