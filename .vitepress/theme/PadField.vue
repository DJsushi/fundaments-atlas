<script setup lang="ts">
// Behind the home title: a field of ciphertext letters. Near the pointer the key is applied and the
// plaintext shows through; the glow fades after the pointer leaves. Static with reduced motion.
import { onBeforeUnmount, onMounted, ref } from 'vue'

const PLAIN = 'THE ONE TIME PAD IS PERFECTLY SECRET IF THE KEY IS UNIFORM AS LONG AS THE MESSAGE AND NEVER USED TWICE '
const A = 65
const canvas = ref<HTMLCanvasElement>()
let cleanup = () => {}

onMounted(() => {
  const cv = canvas.value!, host = cv.parentElement!, ctx = cv.getContext('2d')!
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let cols = 0, rows = 0, cell = 22, dpr = 1, px = -1e4, py = -1e4, raf = 0, ink = '', accent = ''
  let cipher: string[] = [], plain: string[] = [], glow = new Float32Array(0)

  const readColors = () => {
    const s = getComputedStyle(document.documentElement)
    ink = s.getPropertyValue('--vp-c-text-3').trim()
    accent = s.getPropertyValue('--vp-c-brand-1').trim()
  }
  const layout = () => {
    dpr = Math.min(devicePixelRatio || 1, 2)
    const { width, height } = host.getBoundingClientRect()
    cv.width = width * dpr
    cv.height = height * dpr
    cell = Math.max(18, Math.min(26, width / 60))
    cols = Math.ceil(width / cell)
    rows = Math.ceil(height / cell)
    cipher = []
    plain = []
    glow = new Float32Array(cols * rows)
    for (let i = 0; i < cols * rows; i++) {
      const p = PLAIN[i % PLAIN.length]
      plain.push(p)
      // a space stays a space in both texts, so the words keep their shape
      cipher.push(p === ' ' ? ' ' : String.fromCharCode(((p.charCodeAt(0) - A + 1 + Math.floor(Math.random() * 25)) % 26) + A))
    }
    draw()
  }
  const draw = () => {
    raf = 0
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cv.width, cv.height)
    ctx.font = `500 ${cell * 0.58}px 'IBM Plex Mono', ui-monospace, monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const R = cell * 5
    let live = false
    for (let r = 0, i = 0; r < rows; r++)
      for (let c = 0; c < cols; c++, i++) {
        const x = c * cell + cell / 2, y = r * cell + cell / 2
        const d = Math.hypot(x - px, y - py)
        const target = d < R ? 1 - d / R : 0
        // rise fast towards the pointer, fade slowly after it leaves
        glow[i] = target > glow[i] ? target : glow[i] * 0.94
        if (glow[i] < 0.01) glow[i] = 0
        else live = true
        const g = glow[i]
        if (g > 0.35) { ctx.globalAlpha = Math.min(1, 0.4 + g); ctx.fillStyle = accent; ctx.fillText(plain[i], x, y) }
        else { ctx.globalAlpha = 0.32 - g * 0.5; ctx.fillStyle = ink; ctx.fillText(cipher[i], x, y) }
      }
    ctx.globalAlpha = 1
    if (live && !still) raf = requestAnimationFrame(draw)
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(draw) }
  const move = (e: PointerEvent) => {
    if (still) return
    const b = host.getBoundingClientRect()
    px = e.clientX - b.left
    py = e.clientY - b.top
    schedule()
  }
  const leave = () => { px = py = -1e4; schedule() }
  host.addEventListener('pointermove', move)
  host.addEventListener('pointerleave', leave)
  const ro = new ResizeObserver(layout)
  ro.observe(host)
  const mo = new MutationObserver(() => { readColors(); schedule() })
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  readColors()
  document.fonts?.ready.then(schedule)
  cleanup = () => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); ro.disconnect(); mo.disconnect(); cancelAnimationFrame(raf) }
})
onBeforeUnmount(() => cleanup())
</script>

<template>
  <canvas ref="canvas" class="pad-field" aria-hidden="true" />
</template>

<style>
.pad-field {
  position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1;
  /* faint behind the words, stronger towards the right, fading out downward */
  -webkit-mask-image: linear-gradient(90deg, rgb(0 0 0 / 0.2) 0%, rgb(0 0 0 / 0.35) 45%, #000 75%), linear-gradient(to bottom, #000 60%, transparent);
  mask-image: linear-gradient(90deg, rgb(0 0 0 / 0.2) 0%, rgb(0 0 0 / 0.35) 45%, #000 75%), linear-gradient(to bottom, #000 60%, transparent);
  -webkit-mask-composite: source-in; mask-composite: intersect;
}
</style>
