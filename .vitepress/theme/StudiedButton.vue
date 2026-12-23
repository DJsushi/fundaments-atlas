<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vitepress'
import { loadStudied, pagePath, studied, toggleStudied } from './studied'

const route = useRoute()
const path = computed(() => pagePath(route.path))
const on = computed(() => studied.has(path.value))
onMounted(loadStudied)
</script>

<template>
  <div class="atlas-studied">
    <button type="button" class="atlas-btn" :aria-pressed="on" @click="toggleStudied(path)">
      {{ on ? '✓ Studied' : 'Mark as studied' }}
    </button>
  </div>
</template>

<style>
.atlas-studied { margin: 3rem 0 1.5rem; }
</style>
