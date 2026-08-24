<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCollage } from '../../../collage/useCollage'
import { RATIO_PRESETS, EXPORT_EDGE_PRESETS } from '../../../collage/types'
import {
  copyCollageToClipboard,
  downloadBlob,
  exportCollage,
  exportScaleOf,
} from '../../../collage/render'

const {
  mode,
  ratio,
  customRatio,
  setRatio,
  style,
  watermark,
  exportQuality,
  exportEdge,
  designSize,
  canExport,
  setBgImage,
  resetSettings,
  snapshot,
  showToast,
} = useCollage()

const bgInput = ref<HTMLInputElement | null>(null)
const busy = ref(false)

const outputSize = computed(() => {
  const s = exportScaleOf(snapshot(), exportEdge.value)
  return {
    w: Math.round(designSize.value.w * s),
    h: Math.round(designSize.value.h * s),
  }
})

const DENSITY_TILE = [
  { key: 'low', label: '稀疏' },
  { key: 'medium', label: '中等' },
  { key: 'high', label: '密集' },
] as const

const DENSITY_POS = [
  { key: 'top-left', label: '左上' },
  { key: 'top-right', label: '右上' },
  { key: 'center', label: '居中' },
  { key: 'bottom-left', label: '左下' },
  { key: 'bottom-right', label: '右下' },
] as const

const QUALITIES = [
  { key: 'high-jpg', label: '高清 JPG' },
  { key: 'medium-jpg', label: '标准 JPG' },
  { key: 'png', label: '无损 PNG' },
] as const

function onBgPick() {
  bgInput.value?.click()
}
function onBgChange(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.[0]) setBgImage(input.files[0])
  input.value = ''
}

function stamp(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

async function onDownload() {
  if (!canExport.value || busy.value) return
  busy.value = true
  try {
    const res = await exportCollage(snapshot(), exportQuality.value, exportEdge.value)
    downloadBlob(res.blob, `collage-${stamp()}.${res.ext}`)
    showToast(`已导出 ${res.width}×${res.height}`)
  } catch (e) {
    console.error('[Collage] 导出失败:', e)
    showToast('导出失败，请重试')
  } finally {
    busy.value = false
  }
}

async function onCopy() {
  if (!canExport.value || busy.value) return
  busy.value = true
  try {
    await copyCollageToClipboard(snapshot(), exportEdge.value)
    showToast('已复制到剪贴板')
  } catch (e) {
    console.error('[Collage] 复制失败:', e)
    showToast('复制失败，可改用下载')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="cg-right">
    <div class="head">
      <h3>拼图设置</h3>
      <button class="mini" title="恢复默认设置" @click="resetSettings">重置</button>
    </div>

    <!-- 画布设置 -->
    <section v-if="mode === 'layout'">
      <div class="sec-title">画布设置</div>
      <div class="ratio-grid">
        <button
          v-for="r in RATIO_PRESETS"
          :key="r"
          class="chip"
          :class="{ active: ratio === r }"
          @click="setRatio(r)"
        >{{ r }}</button>
        <button class="chip" :class="{ active: ratio === 'custom' }" @click="setRatio('custom')">自定义</button>
      </div>
      <div v-if="ratio === 'custom'" class="field custom-ratio">
        <label>自定义比例</label>
        <div class="row">
          <input v-model.number="customRatio.w" class="input tiny" type="number" min="1" />
          <span>:</span>
          <input v-model.number="customRatio.h" class="input tiny" type="number" min="1" />
        </div>
      </div>
    </section>

    <section v-else>
      <div class="sec-title">拼接信息</div>
      <p class="meta">画布比例由图片自动决定，导出保留原图分辨率。</p>
    </section>

    <!-- 样式调整 -->
    <section>
      <div class="sec-title">样式调整</div>
      <div class="field">
        <label>外边框（上 / 右 / 下 / 左）px</label>
        <div class="four">
          <input v-model.number="style.borderTop" class="input tiny" type="number" min="0" />
          <input v-model.number="style.borderRight" class="input tiny" type="number" min="0" />
          <input v-model.number="style.borderBottom" class="input tiny" type="number" min="0" />
          <input v-model.number="style.borderLeft" class="input tiny" type="number" min="0" />
        </div>
      </div>
      <div class="field">
        <label>间距：{{ style.spacing }}px</label>
        <input v-model.number="style.spacing" type="range" min="0" max="100" />
      </div>
      <div class="field">
        <label>圆角：{{ style.radius }}px</label>
        <input v-model.number="style.radius" type="range" min="0" max="100" />
      </div>
      <div class="field">
        <label>背景颜色</label>
        <input v-model="style.bgColor" class="color" type="color" />
      </div>
      <div class="field">
        <label>背景图片</label>
        <div class="two">
          <button class="btn" @click="onBgPick">上传</button>
          <button class="btn" :disabled="!style.bgImageUrl" @click="setBgImage(null)">移除</button>
        </div>
      </div>
    </section>

    <!-- 水印 -->
    <section>
      <details>
        <summary class="sec-title clickable">水印设置</summary>
        <div class="sec-body">
          <div class="switch">
            <span>启用水印</span>
            <input v-model="watermark.enabled" type="checkbox" />
          </div>
          <div class="field">
            <label>水印文字</label>
            <input v-model="watermark.text" class="input" type="text" placeholder="例如：@我的旅行" />
          </div>
          <div class="field">
            <label>字号：{{ watermark.fontSize }}px</label>
            <input v-model.number="watermark.fontSize" type="range" min="10" max="100" />
          </div>
          <div class="field">
            <label>透明度：{{ watermark.opacity.toFixed(2) }}</label>
            <input v-model.number="watermark.opacity" type="range" min="0.05" max="1" step="0.05" />
          </div>
          <div class="field">
            <label>旋转：{{ watermark.rotation }}°</label>
            <input v-model.number="watermark.rotation" type="range" min="-90" max="90" step="5" />
          </div>
          <div class="field">
            <label>颜色</label>
            <input v-model="watermark.color" class="color" type="color" />
          </div>
          <div class="field">
            <label>平铺密度</label>
            <div class="three">
              <button
                v-for="d in DENSITY_TILE"
                :key="d.key"
                class="chip"
                :class="{ active: watermark.density === d.key }"
                @click="watermark.density = d.key"
              >{{ d.label }}</button>
            </div>
          </div>
          <div class="field">
            <label>单个位置</label>
            <div class="five">
              <button
                v-for="d in DENSITY_POS"
                :key="d.key"
                class="chip small"
                :class="{ active: watermark.density === d.key }"
                @click="watermark.density = d.key"
              >{{ d.label }}</button>
            </div>
          </div>
          <p class="meta">水印只写进导出的图片，不会上传到任何服务器。</p>
        </div>
      </details>
    </section>

    <!-- 导出 -->
    <section>
      <div class="sec-title">导出设置</div>
      <div class="field">
        <label>图片质量</label>
        <div class="three">
          <button
            v-for="q in QUALITIES"
            :key="q.key"
            class="chip small"
            :class="{ active: exportQuality === q.key }"
            @click="exportQuality = q.key"
          >{{ q.label }}</button>
        </div>
      </div>
      <div v-if="mode === 'layout'" class="field">
        <label>长边像素</label>
        <div class="four">
          <button
            v-for="e in EXPORT_EDGE_PRESETS"
            :key="e"
            class="chip small"
            :class="{ active: exportEdge === e }"
            @click="exportEdge = e"
          >{{ e }}</button>
        </div>
      </div>
      <p class="meta">输出尺寸约 {{ outputSize.w }} × {{ outputSize.h }} px</p>
      <div class="export-btns">
        <button class="btn" :disabled="!canExport || busy" @click="onCopy">复制到剪贴板</button>
        <button class="btn btn-primary" :disabled="!canExport || busy" @click="onDownload">
          {{ busy ? '处理中…' : '下载图片' }}
        </button>
      </div>
    </section>

    <input ref="bgInput" type="file" accept="image/*" hidden @change="onBgChange" />
  </div>
</template>

<style scoped>
.cg-right {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.head h3 {
  margin: 0;
}
.mini {
  background: var(--bg-elevated);
  border: 1px solid var(--border-strong);
  color: var(--text-dim);
  border-radius: 4px;
  font-size: 11px;
  padding: 3px 8px;
}
.mini:hover {
  border-color: var(--accent);
  color: var(--accent);
}
section {
  padding: 12px 0;
  border-top: 1px solid var(--border);
}
.sec-title {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--text-dim);
  margin-bottom: 10px;
}
.sec-title.clickable {
  cursor: pointer;
  user-select: none;
}
.sec-body {
  padding-top: 10px;
}
.ratio-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 5px;
}
.ratio-grid .chip {
  border-radius: var(--radius-sm);
  padding: 6px 0;
  text-align: center;
}
.custom-ratio {
  margin-top: 10px;
}
.row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.two,
.three,
.four,
.five {
  display: grid;
  gap: 5px;
}
.two {
  grid-template-columns: 1fr 1fr;
}
.three {
  grid-template-columns: repeat(3, 1fr);
}
.four {
  grid-template-columns: repeat(4, 1fr);
}
.five {
  grid-template-columns: repeat(5, 1fr);
}
.input.tiny {
  padding: 5px 4px;
  text-align: center;
  font-size: 12px;
}
.chip {
  border-radius: var(--radius-sm);
  padding: 6px 4px;
  text-align: center;
}
.chip.small {
  font-size: 11px;
  padding: 5px 2px;
}
.color {
  width: 100%;
  height: 32px;
  padding: 2px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
}
input[type='range'] {
  width: 100%;
  accent-color: var(--accent);
}
.meta {
  font-size: 11px;
  color: var(--text-faint);
  margin: 8px 0;
  line-height: 1.6;
}
.export-btns {
  display: grid;
  gap: 6px;
}
.export-btns .btn {
  width: 100%;
}
</style>
