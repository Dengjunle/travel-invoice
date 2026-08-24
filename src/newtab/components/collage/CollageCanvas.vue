<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useCollage } from '../../../collage/useCollage'
import { coverRect, stitchGeometry, type Rect } from '../../../collage/geometry'
import type { CollagePhoto } from '../../../collage/types'

const {
  mode,
  cells,
  cellRects,
  designSize,
  style,
  photoMap,
  photos,
  stitchPhotos,
  stitchDirection,
  selectedCell,
  selectCell,
  assignToCell,
  clearCell,
  swapCells,
  panCell,
  zoomCell,
  resetCellTransform,
  addFiles,
  movePhoto,
} = useCollage()

const viewport = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const avail = ref({ w: 800, h: 600 })
const dragOverCell = ref<number | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
let pickTarget: number | null = null

let ro: ResizeObserver | null = null
onMounted(() => {
  if (!viewport.value) return
  ro = new ResizeObserver(([entry]) => {
    const r = entry.contentRect
    avail.value = { w: Math.max(80, r.width - 24), h: Math.max(80, r.height - 24) }
  })
  ro.observe(viewport.value)
})
onBeforeUnmount(() => ro?.disconnect())

const scale = computed(() => {
  const { w, h } = designSize.value
  return Math.min(avail.value.w / w, avail.value.h / h, 1.6)
})

/** 尺寸读取失败的图片不参与拼接，保证与几何计算索引一致 */
const stitchItems = computed<CollagePhoto[]>(() =>
  stitchPhotos.value.filter((p) => p.width > 0 && p.height > 0),
)

const stitchRects = computed<Rect[]>(() =>
  mode.value === 'stitch' ? stitchGeometry(stitchItems.value, stitchDirection.value, style).rects : [],
)

const bgStyle = computed(() => ({
  left: '0px',
  top: '0px',
  width: `${designSize.value.w}px`,
  height: `${designSize.value.h}px`,
}))

function photoOf(index: number): CollagePhoto | undefined {
  const fill = cells.value[index]
  return fill ? photoMap.value[fill.photoId] : undefined
}

function cellBoxStyle(r: Rect) {
  return {
    left: `${r.x}px`,
    top: `${r.y}px`,
    width: `${r.w}px`,
    height: `${r.h}px`,
    borderRadius: `${style.radius}px`,
  }
}

function imgStyle(index: number, r: Rect) {
  const fill = cells.value[index]
  const photo = photoOf(index)
  if (!fill || !photo) return {}
  const d = coverRect(r, photo.width, photo.height, fill.zoom, fill.offsetX, fill.offsetY)
  return {
    left: `${d.x - r.x}px`,
    top: `${d.y - r.y}px`,
    width: `${d.w}px`,
    height: `${d.h}px`,
  }
}

function stitchImgStyle(r: Rect) {
  return { left: '0px', top: '0px', width: `${r.w}px`, height: `${r.h}px` }
}

// ---------- 选图 ----------
function pickForCell(index: number) {
  pickTarget = index
  fileInput.value?.click()
}
async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const files = input.files
  input.value = ''
  if (!files?.length) return
  const target = pickTarget
  pickTarget = null
  if (target === null || mode.value === 'stitch') {
    await addFiles(files)
    return
  }
  const added = await addFiles(files, { autoFill: false })
  if (added[0]) assignToCell(target, added[0].id)
  // 多选时剩下的顺次补进后面的空位
  for (const p of added.slice(1)) {
    const idx = cells.value.findIndex((c) => !c)
    if (idx === -1) break
    assignToCell(idx, p.id)
  }
}

// ---------- 拖拽 ----------
function onCellDragStart(index: number, e: DragEvent) {
  if (!cells.value[index]) return
  e.dataTransfer?.setData('text/collage-cell', String(index))
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}

function onCellDragOver(index: number, e: DragEvent) {
  e.preventDefault()
  dragOverCell.value = index
}

async function onCellDrop(index: number, e: DragEvent) {
  e.preventDefault()
  dragOverCell.value = null
  const dt = e.dataTransfer
  if (!dt) return

  const fromCell = dt.getData('text/collage-cell')
  if (fromCell !== '') {
    swapCells(Number(fromCell), index)
    return
  }
  const photoId = dt.getData('text/collage-photo')
  if (photoId) {
    assignToCell(index, photoId)
    return
  }
  if (dt.files?.length) {
    const added = await addFiles(dt.files, { autoFill: false })
    if (added[0]) assignToCell(index, added[0].id)
    for (const p of added.slice(1)) {
      const idx = cells.value.findIndex((c) => !c)
      if (idx === -1) break
      assignToCell(idx, p.id)
    }
  }
}

async function onStageDrop(e: DragEvent) {
  e.preventDefault()
  const files = e.dataTransfer?.files
  if (files?.length) await addFiles(files)
}

// 长图拼接：拖动重排
const stitchDragFrom = ref<number | null>(null)
function onStitchDragStart(i: number) {
  stitchDragFrom.value = i
}
function poolIndexOf(item?: CollagePhoto): number {
  return item ? photos.findIndex((p) => p.id === item.id) : -1
}
function onStitchDrop(i: number, e: DragEvent) {
  e.preventDefault()
  const from = stitchDragFrom.value
  stitchDragFrom.value = null
  if (from === null) {
    onStageDrop(e)
    return
  }
  const a = poolIndexOf(stitchItems.value[from])
  const b = poolIndexOf(stitchItems.value[i])
  if (a >= 0 && b >= 0) movePhoto(a, b)
}

// ---------- 平移 / 缩放 ----------
let panning: { index: number; x: number; y: number } | null = null

function onCellMouseDown(index: number, e: MouseEvent) {
  if (!e.altKey || !cells.value[index]) return
  e.preventDefault()
  selectCell(index)
  panning = { index, x: e.clientX, y: e.clientY }
  window.addEventListener('mousemove', onPanMove)
  window.addEventListener('mouseup', onPanUp)
}
function onPanMove(e: MouseEvent) {
  if (!panning) return
  const k = scale.value || 1
  panCell(panning.index, (e.clientX - panning.x) / k, (e.clientY - panning.y) / k)
  panning.x = e.clientX
  panning.y = e.clientY
}
function onPanUp() {
  panning = null
  window.removeEventListener('mousemove', onPanMove)
  window.removeEventListener('mouseup', onPanUp)
}

function onCellWheel(index: number, e: WheelEvent) {
  if (!cells.value[index]) return
  if (!e.altKey && selectedCell.value !== index) return
  e.preventDefault()
  zoomCell(index, e.deltaY < 0 ? 0.08 : -0.08)
}

function onKey(e: KeyboardEvent) {
  const i = selectedCell.value
  if (i === null) return
  const step = e.shiftKey ? 24 : 8
  const map: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step],
  }
  if (map[e.key]) {
    e.preventDefault()
    panCell(i, map[e.key][0], map[e.key][1])
    return
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault()
    clearCell(i)
  }
  if (e.key === 'Escape') selectCell(null)
}

function onCellClick(index: number) {
  if (!cells.value[index]) {
    pickForCell(index)
    return
  }
  selectCell(selectedCell.value === index ? null : index)
  stage.value?.focus()
}

defineExpose({ pickForCell })
</script>

<template>
  <div ref="viewport" class="cg-viewport">
    <div class="stage-box" :style="{ width: `${designSize.w * scale}px`, height: `${designSize.h * scale}px` }">
      <div
        ref="stage"
        class="cg-stage"
        tabindex="0"
        :style="{
          width: `${designSize.w}px`,
          height: `${designSize.h}px`,
          transform: `scale(${scale})`,
          background: style.bgColor,
        }"
        @keydown="onKey"
        @dragover.prevent
        @drop="onStageDrop"
      >
        <img v-if="style.bgImageUrl" class="cg-bg" :src="style.bgImageUrl" :style="bgStyle" alt="" />

        <!-- 布局模式 -->
        <template v-if="mode === 'layout'">
          <div
            v-for="(r, i) in cellRects"
            :key="i"
            class="cg-cell"
            :class="{
              filled: !!cells[i],
              selected: selectedCell === i,
              dragover: dragOverCell === i,
            }"
            :style="cellBoxStyle(r)"
            :draggable="!!cells[i]"
            @click="onCellClick(i)"
            @dblclick="resetCellTransform(i)"
            @mousedown="onCellMouseDown(i, $event)"
            @wheel="onCellWheel(i, $event)"
            @dragstart="onCellDragStart(i, $event)"
            @dragover="onCellDragOver(i, $event)"
            @dragleave="dragOverCell = null"
            @drop="onCellDrop(i, $event)"
          >
            <img
              v-if="cells[i] && photoOf(i)"
              class="cg-img"
              :src="photoOf(i)!.url"
              :style="imgStyle(i, r)"
              draggable="false"
              alt=""
            />
            <div v-else class="cg-empty" :style="{ fontSize: `${Math.min(r.w, r.h) * 0.22}px` }">＋</div>

            <div v-if="cells[i]" class="cg-cell-tools" :style="{ transform: `scale(${1 / scale})` }">
              <button title="换一张" @click.stop="pickForCell(i)">替</button>
              <button title="复位" @click.stop="resetCellTransform(i)">位</button>
              <button title="移除" class="danger" @click.stop="clearCell(i)">×</button>
            </div>
          </div>
        </template>

        <!-- 长图拼接模式 -->
        <template v-else>
          <div
            v-for="(r, i) in stitchRects"
            :key="stitchItems[i]?.id ?? i"
            class="cg-cell filled"
            :style="cellBoxStyle(r)"
            draggable="true"
            @dragstart="onStitchDragStart(i)"
            @dragover.prevent
            @drop="onStitchDrop(i, $event)"
          >
            <img
              v-if="stitchItems[i]"
              class="cg-img"
              :src="stitchItems[i].url"
              :style="stitchImgStyle(r)"
              draggable="false"
              alt=""
            />
          </div>
          <div v-if="stitchRects.length === 0" class="cg-empty big">＋ 拖入或点击选择图片</div>
        </template>
      </div>
    </div>

    <div v-if="photos.length === 0" class="cg-hint-overlay" @click="pickForCell(0)">
      <div class="cg-hint-card">
        <div class="icon">🧩</div>
        <p class="t">把照片拖进来开始拼图</p>
        <p class="s">支持一次拖入多张，会自动匹配布局</p>
      </div>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept="image/jpeg,image/png,image/webp,image/gif,image/bmp"
      multiple
      hidden
      @change="onFileChange"
    />
  </div>
</template>

<style scoped>
.cg-viewport {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 12px;
}
.stage-box {
  position: relative;
}
.cg-stage {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: top left;
  overflow: hidden;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.45);
  outline: none;
}
.cg-bg {
  position: absolute;
  object-fit: cover;
  pointer-events: none;
}
.cg-cell {
  position: absolute;
  overflow: hidden;
  background: rgba(127, 127, 127, 0.16);
  outline: 1px dashed rgba(127, 127, 127, 0.5);
  outline-offset: -1px;
  cursor: pointer;
}
.cg-cell.filled {
  background: transparent;
  outline: none;
}
.cg-cell.selected {
  outline: 3px solid var(--accent);
  outline-offset: -3px;
}
.cg-cell.dragover {
  outline: 3px solid var(--accent);
  outline-offset: -3px;
  filter: brightness(1.15);
}
.cg-img {
  position: absolute;
  user-select: none;
  -webkit-user-drag: none;
}
.cg-empty {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: rgba(90, 90, 90, 0.6);
  font-weight: 300;
  line-height: 1;
}
.cg-empty.big {
  font-size: 22px;
  font-weight: 400;
}
.cg-cell-tools {
  position: absolute;
  right: 4px;
  top: 4px;
  display: none;
  gap: 3px;
  transform-origin: top right;
}
.cg-cell:hover .cg-cell-tools {
  display: flex;
}
.cg-cell-tools button {
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 5px;
  background: rgba(0, 0, 0, 0.62);
  color: #fff;
  font-size: 11px;
  line-height: 1;
  display: grid;
  place-items: center;
}
.cg-cell-tools button:hover {
  background: var(--accent);
  color: #1a1a1a;
}
.cg-cell-tools button.danger:hover {
  background: var(--danger);
  color: #fff;
}

.cg-hint-overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  pointer-events: none;
}
.cg-hint-card {
  pointer-events: auto;
  cursor: pointer;
  text-align: center;
  padding: 26px 40px;
  border-radius: 16px;
  background: rgba(15, 17, 21, 0.72);
  border: 2px dashed var(--border-strong);
  backdrop-filter: blur(2px);
}
.cg-hint-card .icon {
  font-size: 40px;
}
.cg-hint-card .t {
  margin: 8px 0 2px;
  font-size: 16px;
  font-weight: 600;
  color: var(--text);
}
.cg-hint-card .s {
  margin: 0;
  font-size: 12px;
  color: var(--text-dim);
}
.cg-hint-card:hover {
  border-color: var(--accent);
}
</style>
