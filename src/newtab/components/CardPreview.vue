<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useBatch } from '../../stores/useBatch'
import { getTemplate } from '../../templates'
import { getCanvasSize, mergeSettings } from '../../types'
import { renderCard } from '../../lib/canvasRender'

const { currentItem, settings } = useBatch()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)
const loading = ref(false)

const imgCache = new Map<string, HTMLImageElement>()

function loadImage(url: string): Promise<HTMLImageElement> {
  const cached = imgCache.get(url)
  if (cached && cached.complete) return Promise.resolve(cached)
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      imgCache.set(url, img)
      resolve(img)
    }
    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = url
  })
}

async function redraw() {
  const canvas = canvasRef.value
  const item = currentItem.value
  if (!canvas || !item) return
  if (!item.colors) {
    loading.value = true
    return
  }
  loading.value = false
  const s = mergeSettings(settings, item.visual)
  const template = getTemplate(s.template)
  const size = getCanvasSize(s)

  const container = containerRef.value
  const maxW = container ? container.clientWidth - 8 : 620
  const maxH = container ? container.clientHeight - 8 : 620
  const fit = Math.min(maxW / size.width, maxH / size.height, 1)
  const dpr = window.devicePixelRatio || 1
  const dispW = Math.round(size.width * fit)
  const dispH = Math.round(size.height * fit)

  canvas.style.width = dispW + 'px'
  canvas.style.height = dispH + 'px'
  canvas.width = Math.round(dispW * dpr)
  canvas.height = Math.round(dispH * dpr)

  const ctx = canvas.getContext('2d')!
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  try {
    const img = await loadImage(item.imageUrl)
    renderCard(ctx, dispW, dispH, { template, item, settings: s, img })
  } catch (e) {
    console.error('[Preview] 渲染失败:', e)
  }
}

let raf = 0
function scheduleRedraw() {
  if (raf) cancelAnimationFrame(raf)
  raf = requestAnimationFrame(() => {
    raf = 0
    redraw()
  })
}

// ===== 图片位置拖动 / 方向键微调（仅当图片在区域内可平移时启用）=====
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

const panInfo = computed(() => {
  const item = currentItem.value
  if (!item || !item.width || !item.height) return null
  const s = mergeSettings(settings, item.visual)
  const template = getTemplate(s.template)
  const size = getCanvasSize(s)
  const rotated = !!(template.rotateForLandscape && size.width > size.height)
  const renderW = rotated ? size.height : size.width
  const renderH = rotated ? size.width : size.height
  const fill = s.photoFill
  const fit: 'cover' | 'contain' = fill ? 'cover' : (s.photoFit || 'cover')
  const pr = fill ? { x: 0, y: 0, w: 1, h: 1 } : template.photo
  const minD = Math.min(renderW, renderH)
  const pad = fill ? 0 : (s.photoPadding || 0) * (minD / 540)
  const slotRW = Math.max(1, pr.w * renderW - 2 * pad)
  const slotRH = Math.max(1, pr.h * renderH - 2 * pad)
  const iw = item.width, ih = item.height
  let slackX = 0, slackY = 0
  if (fit === 'contain') {
    const scale = Math.min(slotRW / iw, slotRH / ih)
    slackX = slotRW - iw * scale
    slackY = slotRH - ih * scale
  } else {
    const scale = Math.max(slotRW / iw, slotRH / ih)
    slackX = iw - slotRW / scale
    slackY = ih - slotRH / scale
  }
  return { rotated, size, slackX, slackY, pannable: slackX > 0.5 || slackY > 0.5 }
})

const dragging = ref(false)
let dragStart = { x: 0, y: 0, ox: 0, oy: 0 }

function panStateWithScale() {
  const info = panInfo.value
  const canvas = canvasRef.value
  if (!info || !canvas) return null
  const displayScale = canvas.clientWidth / info.size.width
  return { ...info, displayScale }
}

function onPointerDown(e: PointerEvent) {
  const st = panStateWithScale()
  const item = currentItem.value
  if (!st || !st.pannable || !item) return
  dragging.value = true
  dragStart = { x: e.clientX, y: e.clientY, ox: item.visual.photoOffsetX || 0, oy: item.visual.photoOffsetY || 0 }
  ;(e.target as Element).setPointerCapture?.(e.pointerId)
}
function onPointerMove(e: PointerEvent) {
  if (!dragging.value) return
  const st = panStateWithScale()
  const item = currentItem.value
  if (!st || !item) return
  const ddx = e.clientX - dragStart.x
  const ddy = e.clientY - dragStart.y
  let drx = 0, dry = 0
  if (st.rotated) { drx = -ddy / st.displayScale; dry = ddx / st.displayScale }
  else { drx = ddx / st.displayScale; dry = ddy / st.displayScale }
  let nox = dragStart.ox, noy = dragStart.oy
  if (st.slackX > 0.5) nox = clamp(dragStart.ox + (2 * drx) / st.slackX, -1, 1)
  if (st.slackY > 0.5) noy = clamp(dragStart.oy + (2 * dry) / st.slackY, -1, 1)
  item.visual.photoOffsetX = nox
  item.visual.photoOffsetY = noy
}
function onPointerUp(e: PointerEvent) {
  if (!dragging.value) return
  dragging.value = false
  ;(e.target as Element).releasePointerCapture?.(e.pointerId)
}
function onDblClick() {
  const item = currentItem.value
  if (!item) return
  item.visual.photoOffsetX = 0
  item.visual.photoOffsetY = 0
}
function onKeydown(e: KeyboardEvent) {
  const item = currentItem.value
  if (!item) return
  const t = e.target as HTMLElement | null
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
  const st = panInfo.value
  if (!st || !st.pannable) return
  const step = e.shiftKey ? 0.2 : 0.05
  let dx = 0, dy = 0
  switch (e.key) {
    case 'ArrowRight': dx = 1; break
    case 'ArrowLeft': dx = -1; break
    case 'ArrowUp': dy = -1; break
    case 'ArrowDown': dy = 1; break
    default: return
  }
  e.preventDefault()
  let nox = item.visual.photoOffsetX || 0, noy = item.visual.photoOffsetY || 0
  if (st.rotated) {
    const drx = -dy, dry = dx
    if (st.slackX > 0.5) nox = clamp(nox + step * drx, -1, 1)
    if (st.slackY > 0.5) noy = clamp(noy + step * dry, -1, 1)
  } else {
    if (st.slackX > 0.5) nox = clamp(nox + step * dx, -1, 1)
    if (st.slackY > 0.5) noy = clamp(noy + step * dy, -1, 1)
  }
  item.visual.photoOffsetX = nox
  item.visual.photoOffsetY = noy
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

onMounted(() => scheduleRedraw())
onBeforeUnmount(() => { if (raf) cancelAnimationFrame(raf) })

// 监听当前票根的视觉设置(每张独立)与字段/配色变化
watch(
  () => currentItem.value && [
    currentItem.value.visual,
    currentItem.value.fields,
    currentItem.value.visible,
    currentItem.value.colors,
    currentItem.value.processing,
    currentItem.value.id,
    settings.fontSize,
    settings.fontColorMode,
    settings.fontColor,
    settings.barcodeScale,
  ],
  () => scheduleRedraw(),
  { deep: true },
)

window.addEventListener('resize', scheduleRedraw)
onBeforeUnmount(() => window.removeEventListener('resize', scheduleRedraw))
</script>

<template>
  <div class="preview-wrap" ref="containerRef">
    <div v-if="currentItem?.processing && !currentItem.colors" class="loading">处理中…</div>
    <canvas
      ref="canvasRef"
      class="preview-canvas"
      :class="{ pannable: panInfo?.pannable, grabbing: dragging }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @dblclick="onDblClick"
    />
    <div v-if="panInfo?.pannable && currentItem" class="pan-hint">拖动图片可调整位置 · 方向键微调 · 双击复位</div>
  </div>
</template>

<style scoped>
.preview-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  position: relative;
}
.preview-canvas {
  border-radius: 6px;
  box-shadow: var(--shadow);
}
.preview-canvas.pannable { cursor: grab; touch-action: none; }
.preview-canvas.grabbing { cursor: grabbing; }
.pan-hint {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  font-size: 12px;
  padding: 5px 12px;
  border-radius: 999px;
  pointer-events: none;
  white-space: nowrap;
  z-index: 3;
}
.loading {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--bg-elevated);
  border: 1px solid var(--border-strong);
  padding: 4px 14px;
  border-radius: 999px;
  font-size: 12px;
  z-index: 2;
}
</style>