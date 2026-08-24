// ===== 拼图模块状态管理（单例 composable，与 useBatch 保持同样风格）=====
import { computed, reactive, ref, watch } from 'vue'
import type {
  CellFill,
  CollageMode,
  CollagePhoto,
  CollageStyle,
  CollageWatermark,
  ExportQuality,
  StitchDirection,
} from './types'
import { DEFAULT_STYLE, DEFAULT_WATERMARK, EXPORT_EDGE_PRESETS } from './types'
import { DEFAULT_LAYOUT_ID, LAYOUTS, LAYOUT_MAP, type LayoutDef } from './layouts'
import { layoutCellRects, layoutDesignSize, stitchGeometry, type Rect } from './geometry'
import type { CollageSnapshot } from './render'

const SUPPORTED = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/bmp']
const MAX_SIZE = 50 * 1024 * 1024
const STORAGE_KEY = 'travel-invoice:collage'

let uid = 0
function nextId(): string {
  uid += 1
  return `cg-${Date.now().toString(36)}-${uid}`
}

function emptyFill(photoId: string): CellFill {
  return { photoId, offsetX: 0, offsetY: 0, zoom: 1 }
}

// ---------- 状态 ----------
const mode = ref<CollageMode>('layout')
const layoutId = ref<string>(DEFAULT_LAYOUT_ID)
const ratio = ref<string>('1:1')
const customRatio = reactive({ w: 4, h: 5 })
const photos = reactive<CollagePhoto[]>([])
const cells = ref<(CellFill | null)[]>([])
const selectedCell = ref<number | null>(null)
const stitchDirection = ref<StitchDirection>('vertical')
const style = reactive<CollageStyle>({ ...DEFAULT_STYLE })
const watermark = reactive<CollageWatermark>({ ...DEFAULT_WATERMARK })
const exportQuality = ref<ExportQuality>('high-jpg')
const exportEdge = ref<number>(2048)
const toast = ref<string>('')

let toastTimer: ReturnType<typeof setTimeout> | null = null
export function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2200)
}

// ---------- 本地偏好 ----------
function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const obj = JSON.parse(raw) as Record<string, unknown>
    if (obj.style && typeof obj.style === 'object') {
      Object.assign(style, obj.style, { bgImageUrl: '' })
    }
    if (obj.watermark && typeof obj.watermark === 'object') Object.assign(watermark, obj.watermark)
    if (typeof obj.exportQuality === 'string') exportQuality.value = obj.exportQuality as ExportQuality
    if (
      typeof obj.exportEdge === 'number' &&
      (EXPORT_EDGE_PRESETS as readonly number[]).includes(obj.exportEdge)
    ) {
      exportEdge.value = obj.exportEdge
    }
    if (typeof obj.ratio === 'string') ratio.value = obj.ratio
  } catch {
    /* 忽略存储异常 */
  }
}
loadPersisted()

watch(
  [() => ({ ...style }), () => ({ ...watermark }), exportQuality, exportEdge, ratio],
  () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          style: { ...style, bgImageUrl: '' },
          watermark: { ...watermark },
          exportQuality: exportQuality.value,
          exportEdge: exportEdge.value,
          ratio: ratio.value,
        }),
      )
    } catch {
      /* 忽略存储异常 */
    }
  },
  { deep: true },
)

// ---------- 派生 ----------
const currentLayout = computed<LayoutDef>(() => LAYOUT_MAP[layoutId.value] ?? LAYOUT_MAP[DEFAULT_LAYOUT_ID])

/** 长图拼接使用素材池的顺序 */
const stitchPhotos = computed<CollagePhoto[]>(() => photos.slice())

const designSize = computed(() => {
  if (mode.value === 'stitch') return stitchGeometry(stitchPhotos.value, stitchDirection.value, style).size
  return layoutDesignSize(ratio.value, customRatio.w, customRatio.h)
})

const cellRects = computed<Rect[]>(() =>
  layoutCellRects(currentLayout.value, layoutDesignSize(ratio.value, customRatio.w, customRatio.h), style),
)

const photoMap = computed<Record<string, CollagePhoto>>(() =>
  Object.fromEntries(photos.map((p) => [p.id, p])),
)

const usedPhotoIds = computed<Set<string>>(
  () => new Set(cells.value.filter((c): c is CellFill => !!c).map((c) => c.photoId)),
)

const filledCount = computed(() => cells.value.filter(Boolean).length)

const canExport = computed(() =>
  mode.value === 'layout' ? filledCount.value > 0 : photos.length > 0,
)

// ---------- 单元格 ----------
function syncCells() {
  const n = currentLayout.value.count
  const next: (CellFill | null)[] = []
  for (let i = 0; i < n; i++) next.push(cells.value[i] ?? null)
  cells.value = next
  if (selectedCell.value !== null && selectedCell.value >= n) selectedCell.value = null
}

function setLayout(id: string) {
  if (!LAYOUT_MAP[id]) return
  const prevFills = cells.value.filter((c): c is CellFill => !!c)
  layoutId.value = id
  const n = LAYOUT_MAP[id].count
  const next: (CellFill | null)[] = new Array(n).fill(null)
  // 换布局时按顺序把已有图片重新塞进去，不丢内容
  prevFills.slice(0, n).forEach((f, i) => (next[i] = f))
  cells.value = next
  if (selectedCell.value !== null && selectedCell.value >= n) selectedCell.value = null
}

syncCells()

function firstEmptyCell(): number {
  return cells.value.findIndex((c) => !c)
}

function assignToCell(index: number, photoId: string) {
  if (index < 0 || index >= cells.value.length) return
  const next = cells.value.slice()
  next[index] = emptyFill(photoId)
  cells.value = next
}

function clearCell(index: number) {
  if (index < 0 || index >= cells.value.length) return
  const next = cells.value.slice()
  next[index] = null
  cells.value = next
  if (selectedCell.value === index) selectedCell.value = null
}

/** 把 from 单元格的内容拖到 to：两边都有图片则交换 */
function swapCells(from: number, to: number) {
  if (from === to) return
  const next = cells.value.slice()
  if (from < 0 || to < 0 || from >= next.length || to >= next.length) return
  const tmp = next[to]
  next[to] = next[from]
  next[from] = tmp
  cells.value = next
  selectedCell.value = to
}

function selectCell(index: number | null) {
  selectedCell.value = index
}

function resetCellTransform(index: number) {
  const fill = cells.value[index]
  if (!fill) return
  const next = cells.value.slice()
  next[index] = { ...fill, offsetX: 0, offsetY: 0, zoom: 1 }
  cells.value = next
}

/** 按设计空间的像素位移平移单元格内的图片 */
function panCell(index: number, dxDesign: number, dyDesign: number) {
  const fill = cells.value[index]
  const rect = cellRects.value[index]
  const photo = fill ? photoMap.value[fill.photoId] : undefined
  if (!fill || !rect || !photo) return
  const scale = Math.max(rect.w / photo.width, rect.h / photo.height) * Math.max(1, fill.zoom)
  const maxDx = Math.max(0, (photo.width * scale - rect.w) / 2)
  const maxDy = Math.max(0, (photo.height * scale - rect.h) / 2)
  const nx = maxDx > 0 ? fill.offsetX + dxDesign / maxDx : 0
  const ny = maxDy > 0 ? fill.offsetY + dyDesign / maxDy : 0
  const clamp = (v: number) => Math.max(-1, Math.min(1, v))
  const next = cells.value.slice()
  next[index] = { ...fill, offsetX: clamp(nx), offsetY: clamp(ny) }
  cells.value = next
}

function zoomCell(index: number, delta: number) {
  const fill = cells.value[index]
  if (!fill) return
  const zoom = Math.max(1, Math.min(4, Number((fill.zoom + delta).toFixed(3))))
  const next = cells.value.slice()
  next[index] = { ...fill, zoom }
  cells.value = next
}

// ---------- 素材 ----------
function loadSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => resolve({ width: 0, height: 0 })
    img.src = url
  })
}

/** 数量刚好匹配时自动切到对应张数的布局，省一次手动选择 */
function autoPickLayout(total: number) {
  if (LAYOUT_MAP[layoutId.value]?.count === total) return
  const exact = LAYOUTS.filter((l) => l.count === total)
  if (exact.length > 0) {
    setLayout(exact[0].id)
    return
  }
  const bigger = LAYOUTS.filter((l) => l.count > total).sort((a, b) => a.count - b.count)[0]
  if (bigger) setLayout(bigger.id)
}

async function addFiles(
  files: File[] | FileList,
  opts: { autoFill?: boolean } = {},
): Promise<CollagePhoto[]> {
  const autoFill = opts.autoFill !== false
  const list = Array.from(files).filter((f) => {
    if (!SUPPORTED.includes(f.type)) {
      showToast(`不支持的格式：${f.name}`)
      return false
    }
    if (f.size > MAX_SIZE) {
      showToast(`图片过大（>50MB）：${f.name}`)
      return false
    }
    return true
  })
  if (list.length === 0) return []

  const wasEmpty = photos.length === 0
  const added: CollagePhoto[] = []
  for (const file of list) {
    const url = URL.createObjectURL(file)
    const { width, height } = await loadSize(url)
    const photo: CollagePhoto = { id: nextId(), name: file.name, url, width, height }
    photos.push(photo)
    added.push(photo)
  }

  if (mode.value === 'layout' && autoFill) {
    if (wasEmpty) autoPickLayout(added.length)
    for (const p of added) {
      const idx = firstEmptyCell()
      if (idx === -1) break
      assignToCell(idx, p.id)
    }
  }
  showToast(`已添加 ${added.length} 张图片`)
  return added
}

function removePhoto(id: string) {
  const idx = photos.findIndex((p) => p.id === id)
  if (idx === -1) return
  URL.revokeObjectURL(photos[idx].url)
  photos.splice(idx, 1)
  cells.value = cells.value.map((c) => (c && c.photoId === id ? null : c))
}

function movePhoto(from: number, to: number) {
  if (from < 0 || to < 0 || from >= photos.length || to >= photos.length || from === to) return
  const [p] = photos.splice(from, 1)
  photos.splice(to, 0, p)
}

/** 把还没用上的素材依次填进空单元格 */
function fillEmptyCells() {
  const unused = photos.filter((p) => !usedPhotoIds.value.has(p.id))
  let n = 0
  for (const p of unused) {
    const idx = firstEmptyCell()
    if (idx === -1) break
    assignToCell(idx, p.id)
    n++
  }
  showToast(n > 0 ? `已填充 ${n} 张` : '没有可填充的素材')
}

/** 随机打乱当前已放入的图片（保留每格的平移缩放归零） */
function shuffle() {
  if (mode.value === 'stitch') {
    for (let i = photos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = photos[i]
      photos[i] = photos[j]
      photos[j] = tmp
    }
    showToast('已随机排序')
    return
  }
  const fills = cells.value.filter((c): c is CellFill => !!c)
  for (let i = fills.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[fills[i], fills[j]] = [fills[j], fills[i]]
  }
  let k = 0
  cells.value = cells.value.map((c) => (c ? { ...fills[k++], offsetX: 0, offsetY: 0 } : null))
  showToast('已随机排列')
}

function clearAll() {
  for (const p of photos) URL.revokeObjectURL(p.url)
  photos.splice(0, photos.length)
  cells.value = cells.value.map(() => null)
  selectedCell.value = null
  showToast('已清空画布')
}

function setBgImage(file: File | null) {
  if (style.bgImageUrl) URL.revokeObjectURL(style.bgImageUrl)
  style.bgImageUrl = file ? URL.createObjectURL(file) : ''
}

function setRatio(value: string) {
  ratio.value = value
}

function setMode(next: CollageMode) {
  mode.value = next
  selectedCell.value = null
}

/** 打一份纯数据快照，交给渲染层导出（避免渲染层依赖响应式对象） */
function snapshot(): CollageSnapshot {
  return {
    mode: mode.value,
    layout: currentLayout.value,
    ratio: ratio.value,
    customW: customRatio.w,
    customH: customRatio.h,
    cells: cells.value.map((c) => (c ? { ...c } : null)),
    photoMap: Object.fromEntries(photos.map((p) => [p.id, { ...p }])),
    stitchPhotos: photos.filter((p) => p.width > 0 && p.height > 0).map((p) => ({ ...p })),
    stitchDirection: stitchDirection.value,
    style: { ...style },
    watermark: { ...watermark },
  }
}

function resetSettings() {
  if (style.bgImageUrl) URL.revokeObjectURL(style.bgImageUrl)
  Object.assign(style, DEFAULT_STYLE, { bgImageUrl: '' })
  Object.assign(watermark, DEFAULT_WATERMARK)
  exportQuality.value = 'high-jpg'
  exportEdge.value = 2048
  showToast('已恢复默认设置')
}

export function useCollage() {
  return {
    // 状态
    mode,
    layoutId,
    ratio,
    customRatio,
    photos,
    cells,
    selectedCell,
    stitchDirection,
    style,
    watermark,
    exportQuality,
    exportEdge,
    toast,
    // 派生
    currentLayout,
    designSize,
    cellRects,
    stitchPhotos,
    photoMap,
    usedPhotoIds,
    filledCount,
    canExport,
    // 行为
    setMode,
    setLayout,
    setRatio,
    addFiles,
    removePhoto,
    movePhoto,
    fillEmptyCells,
    assignToCell,
    clearCell,
    swapCells,
    selectCell,
    panCell,
    zoomCell,
    resetCellTransform,
    shuffle,
    clearAll,
    setBgImage,
    resetSettings,
    snapshot,
    showToast,
  }
}
