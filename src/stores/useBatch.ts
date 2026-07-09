// ===== 批次状态管理（单例 composable）=====
import { reactive, computed, ref, watch, toRaw } from 'vue'
import type { TicketItem, Settings, TicketVisual, TicketFields, FieldVisibility, ColorPalette } from '../types'
import { closestRatioByPhoto, PORTRAIT_RATIOS, LANDSCAPE_RATIOS } from '../types'
import { getTemplate } from '../templates'
import { readExif } from '../lib/exif'
import { extractColors, loadImageFromFile } from '../lib/colorExtract'
import { generateUniqueTicketCode } from '../lib/ticketCode'

const SUPPORTED = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
const MAX_SIZE = 50 * 1024 * 1024 // 50MB
const STORAGE_KEY = 'travel-invoice:settings'
// 永久保留在本地、新打开沿用的偏好（文字大小/颜色 + 导出偏好）
const PERSIST_KEYS = ['fontSize', 'fontColorMode', 'fontColor', 'barcodeScale', 'exportFormat', 'exportScale'] as const

function loadPersisted(): Partial<Settings> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const obj = raw ? JSON.parse(raw) : {}
    const out: Record<string, unknown> = {}
    for (const k of PERSIST_KEYS) if (k in obj) out[k] = obj[k]
    return out as Partial<Settings>
  } catch {
    return {}
  }
}

let uid = 0
function nextId(): string {
  uid += 1
  return `tk-${Date.now().toString(36)}-${uid}`
}

// 单例状态
const items = reactive<TicketItem[]>([])
const currentIndex = ref(0)
const settings = reactive<Settings>({
  ratio: '3:2',
  customWidth: 1080,
  customHeight: 720,
  template: 'classic',
  watermark: false,
  photoRatio: 0.62,
  photoPadding: 0,
  photoFill: false,
  exportFormat: 'png',
  exportScale: 2,
  fontSize: 36,
  fontColorMode: 'theme',
  fontColor: '#ffffff',
  barcodeScale: 1,
  bgBoardEnabled: false,
  bgBoardColor: 'fixedWhite',
  bgBoardMargin: 0.06,
  bgBoardRatio: 'auto',
  photoFit: 'cover',
  photoOffsetX: 0,
  photoOffsetY: 0,
  ...loadPersisted(),
})

// 偏好变更后写入本地
watch(
  settings,
  () => {
    try {
      const out: Record<string, unknown> = {}
      for (const k of PERSIST_KEYS) out[k] = (toRaw(settings) as Record<string, unknown>)[k]
      localStorage.setItem(STORAGE_KEY, JSON.stringify(out))
    } catch {
      /* 忽略存储异常 */
    }
  },
  { deep: true },
)

const currentItem = computed<TicketItem | null>(() =>
  items.length > 0 ? items[currentIndex.value] ?? null : null,
)

/** 当前票根的视觉设置（每张独立） */
const visual = computed<TicketVisual | undefined>(() => currentItem.value?.visual)

/** 新图的默认视觉设置：经典票根默认横向(3:2)并锁定，其余沿用全局默认 */

function defaultVisual(): TicketVisual {
  const isPortrait = settings.template === 'vertical'
  return {
    template: settings.template,
    ratio: isPortrait ? '3:4' : '3:2',
    customWidth: settings.customWidth,
    customHeight: settings.customHeight,
    watermark: settings.watermark,
    photoPadding: settings.photoPadding,
    photoFill: false,
    ratioTouched: false,
    bgBoardEnabled: false,
    bgBoardColor: 'fixedWhite',
    bgBoardMargin: 0.06,
    bgBoardRatio: 'auto',
    photoFit: 'cover',
    photoOffsetX: 0,
    photoOffsetY: 0,
  }
}

function usedCodes(): Set<string> {
  return new Set(items.map((i) => i.fields.code).filter(Boolean))
}

async function processItem(item: TicketItem) {
  item.processing = true
  try {
    // 一次加载图片，同时用于尺寸与主题色提取（避免重复解码，加快速度）
    const [exif, img] = await Promise.all([readExif(item.file), loadImageFromFile(item.file)])
    item.exif = exif
    item.width = img.naturalWidth
    item.height = img.naturalHeight
    if (exif.date) item.fields.date = exif.date
    if (exif.device) item.fields.device = exif.device
    if (!item.fields.code) {
      item.fields.code = generateUniqueTicketCode(usedCodes())
    }
    item.colors = extractColors(img)
    // 按图片方向自动选择模板：横向→经典，竖向→竖版
    item.visual.template = item.width >= item.height ? 'classic' : 'vertical'
    item.visual.photoFit = 'cover'
    item.visual.photoOffsetX = 0
    item.visual.photoOffsetY = 0
    // 按图片在票根照片区的最佳渲染比例自动匹配（仅在该模板方向的候选中）
    if (!item.visual.ratioTouched && item.visual.ratio !== 'custom') {
      // 按图片在票根照片区的最佳渲染比例自动匹配（仅在该模板方向的候选中）
      const tpl = getTemplate(item.visual.template)
      const candidates = tpl.rotateForLandscape ? PORTRAIT_RATIOS : LANDSCAPE_RATIOS
      item.visual.ratio = closestRatioByPhoto(item.width, item.height, tpl.photo.w, tpl.photo.h, candidates)
    }
  } catch (e) {
    item.error = e instanceof Error ? e.message : '处理失败'
  } finally {
    item.processing = false
  }
}

/** 添加文件到批次 */
async function addFiles(files: File[] | FileList) {
  const list = Array.from(files).filter((f) => {
    if (!SUPPORTED.includes(f.type)) {
      console.warn(`[Batch] 不支持的格式: ${f.name}`)
      return false
    }
    if (f.size > MAX_SIZE) {
      console.warn(`[Batch] 图片过大(>50MB): ${f.name}`)
      return false
    }
    return true
  })

  for (const file of list) {
    const raw: TicketItem = {
      id: nextId(),
      file,
      imageUrl: URL.createObjectURL(file),
      width: 0,
      height: 0,
      exif: { date: null, dateSource: 'none', device: null, gps: null },
      colors: null,
      fields: { date: '', device: '', location: '', code: '' },
      visible: { date: true, device: true, location: true, code: true },
      colorLocked: false,
      processing: true,
      error: null,
      visual: defaultVisual(),
    }
    items.push(raw)
    // 关键：取响应式代理引用，确保后续修改触发 UI 更新
    const item = items[items.length - 1]
    processItem(item)
  }
  // 添加完成后，直接跳转到最新添加的那张照片
  if (list.length > 0 && items.length > 0) {
    currentIndex.value = items.length - 1
  }
}

function removeItem(index: number) {
  const item = items[index]
  if (item) URL.revokeObjectURL(item.imageUrl)
  items.splice(index, 1)
  if (currentIndex.value >= items.length) {
    currentIndex.value = Math.max(0, items.length - 1)
  }
}

function clearAll() {
  for (const item of items) URL.revokeObjectURL(item.imageUrl)
  items.splice(0, items.length)
  currentIndex.value = 0
}

function selectItem(index: number) {
  if (index >= 0 && index < items.length) currentIndex.value = index
}

function moveItem(from: number, to: number) {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length) return
  const [item] = items.splice(from, 1)
  items.splice(to, 0, item)
  currentIndex.value = to
}

function updateField(field: keyof TicketFields, value: string) {
  if (currentItem.value) currentItem.value.fields[field] = value
}

function updateVisibility(field: keyof FieldVisibility, value: boolean) {
  if (currentItem.value) currentItem.value.visible[field] = value
}

function syncLocationToBatch() {
  if (!currentItem.value) return
  const loc = currentItem.value.fields.location
  for (const item of items) {
    item.fields.location = loc
  }
}

async function reshuffleColors(candidateIndex = 0) {
  const item = currentItem.value
  if (!item || item.colorLocked) return
  item.processing = true
  try {
    const img = await loadImageFromFile(item.file)
    item.colors = extractColors(img, candidateIndex)
  } finally {
    item.processing = false
  }
}

function setColorLocked(locked: boolean) {
  if (currentItem.value) currentItem.value.colorLocked = locked
}

function setColors(colors: ColorPalette) {
  if (currentItem.value) currentItem.value.colors = colors
}

/** 点击色板某个候选色，设为主色 */
function setPrimaryColor(hex: string) {
  const item = currentItem.value
  if (!item || !item.colors) return
  const palette = item.colors.palette
  const secondary = palette.find((c) => c !== hex) ?? item.colors.secondary
  item.colors = { primary: hex, secondary, palette }
}

/** 切换模板：经典=横向(3:2)、竖版=纵向(3:4) 并锁定方向；其余保持当前比例 */
function setTemplate(id: string) {
  const item = currentItem.value
  if (!item) return
  item.visual.template = id
  item.visual.photoFit = 'cover'
  item.visual.photoOffsetX = 0
  item.visual.photoOffsetY = 0
  // 用户自定义尺寸则保留，否则按新模板照片区重新匹配
  if (item.visual.ratio === 'custom') return
  const tpl = getTemplate(id)
  const candidates = tpl.rotateForLandscape ? PORTRAIT_RATIOS : LANDSCAPE_RATIOS
  if (item.width && item.height) {
    item.visual.ratio = closestRatioByPhoto(item.width, item.height, tpl.photo.w, tpl.photo.h, candidates)
  } else {
    item.visual.ratio = tpl.rotateForLandscape ? '3:4' : '3:2'
  }
  item.visual.ratioTouched = false
}

function setPhotoFill(fill: boolean) {
  const item = currentItem.value
  if (!item) return
  item.visual.photoFill = fill
}

function setPhotoFit(fit: 'cover' | 'contain') {
  const item = currentItem.value
  if (!item) return
  item.visual.photoFit = fit
}

function resetPhotoOffset() {
  const item = currentItem.value
  if (!item) return
  item.visual.photoOffsetX = 0
  item.visual.photoOffsetY = 0
}

export function useBatch() {
  return {
    items,
    currentIndex,
    settings,
    visual,
    currentItem,
    count: computed(() => items.length),
    addFiles,
    removeItem,
    clearAll,
    selectItem,
    moveItem,
    updateField,
    updateVisibility,
    syncLocationToBatch,
    reshuffleColors,
    setColorLocked,
    setColors,
    setPrimaryColor,
    setTemplate,
    setPhotoFill,
    setPhotoFit,
    resetPhotoOffset,
  }
}