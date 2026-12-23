<script setup lang="ts">
// "Reveal all answers" for the <details> between this button and the next h2 (the Self-check section).
import { onBeforeUnmount, onMounted, ref } from 'vue'

const root = ref<HTMLElement>()
const all = ref(false)
let ds: HTMLDetailsElement[] = []
const paint = () => { all.value = ds.length > 0 && ds.every(d => d.open) }

onMounted(() => {
  for (let e = root.value?.nextElementSibling; e && e.tagName !== 'H2'; e = e.nextElementSibling)
    ds.push(...(e instanceof HTMLDetailsElement ? [e] : e.querySelectorAll('details')))
  ds.forEach(d => d.addEventListener('toggle', paint))
  paint()
})
onBeforeUnmount(() => ds.forEach(d => d.removeEventListener('toggle', paint)))
function toggle() { const open = !all.value; ds.forEach(d => (d.open = open)); paint() }
</script>

<template>
  <p ref="root" class="atlas-reveal"><button type="button" class="atlas-btn" @click="toggle">{{ all ? 'Hide all answers' : 'Reveal all answers' }}</button></p>
</template>
