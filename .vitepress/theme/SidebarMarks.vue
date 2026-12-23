<script setup lang="ts">
// Ticks studied pages in the sidebar (data-studied on the links; atlas.css draws the mark).
import { nextTick, onMounted, watch } from 'vue'
import { useRoute } from 'vitepress'
import { loadStudied, pagePath, studied } from './studied'

const route = useRoute()
function mark() {
  for (const a of document.querySelectorAll<HTMLAnchorElement>('.VPSidebar a[href]'))
    a.toggleAttribute('data-studied', studied.has(pagePath(a.getAttribute('href')!)))
}
onMounted(() => {
  loadStudied()
  watch([() => route.path, () => [...studied].join()], () => nextTick(mark), { immediate: true })
})
</script>

<template><span hidden /></template>
