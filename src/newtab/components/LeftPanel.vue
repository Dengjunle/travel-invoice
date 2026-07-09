<script setup lang="ts">
import { computed } from 'vue'
import { useBatch } from '../../stores/useBatch'
import { RATIO_LIST, PORTRAIT_RATIOS, LANDSCAPE_RATIOS } from '../../types'
import type { Ratio } from '../../types'

const { settings, currentItem, setPhotoFill, resetPhotoOffset } = useBatch()
const item = computed(() => currentItem.value)

const BOARD_COLORS = [
  { v: 'fixedWhite', label: '白色' },
  { v: 'primary', label: '主色' },
  { v: 'primaryTint', label: '主色淡' },
  { v: 'primaryLight', label: '主色亮' },
  { v: 'secondary', label: '辅助色' },
]

const BOARD_RATIOS: Array<{ v: string; label: string }> = [
  { v: 'auto', label: '跟随票根' },
  ...RATIO_LIST.map((r) => ({ v: r, label: r })),
]

const availableRatios = computed(() => {
  if (!item.value) return RATIO_LIST
  return item.value.visual.template === 'vertical' ? PORTRAIT_RATIOS : LANDSCAPE_RATIOS
})

function pickRatio(r: string) {
  if (!item.value) return
  item.value.visual.ratioTouched = true
  item.value.visual.ratio = r as Ratio
}
function touchCustom() {
  if (!item.value) return
  item.value.visual.ratioTouched = true
  item.value.visual.ratio = 'custom'
}
</script>

<template>
  <div>
    <template v-if="item">
      <h3>尺寸与比例</h3>
      <div class="switch">
        <span>图片填满整张票根</span>
        <input type="checkbox" :checked="item.visual.photoFill" @change="setPhotoFill(($event.target as HTMLInputElement).checked)" />
      </div>
      <div v-if="!item.visual.photoFill" class="field">
        <label>图片填充</label>
        <div class="ratio-grid">
          <button class="chip" :class="{ active: (item.visual.photoFit || 'cover') === 'contain' }" @click="item.visual.photoFit = 'contain'">完整显示</button>
          <button class="chip" :class="{ active: (item.visual.photoFit || 'cover') === 'cover' }" @click="item.visual.photoFit = 'cover'">填满裁切</button>
        </div>
        <span class="hint">完整显示=不裁切(可能留边)；填满裁切=铺满区域，可拖动调整位置</span>
        <button v-if="(item.visual.photoOffsetX || 0) !== 0 || (item.visual.photoOffsetY || 0) !== 0" class="link-btn" @click="resetPhotoOffset">复位图片位置</button>
      </div>
      <div v-if="item.visual.photoFill" class="hint">填满模式：图片占满整张票根，信息叠加显示在图片上</div>
      <div class="field">
        <label>预设比例</label>
        <div class="ratio-grid">
          <button
            v-for="r in availableRatios"
            :key="r"
            class="chip"
            :class="{ active: item.visual.ratio === r }"
            @click="pickRatio(r)"
          >{{ r }}</button>
        </div>
      </div>

      <div class="field">
        <label>自定义尺寸（px）</label>
        <div class="custom-size">
          <input class="input" type="number" v-model.number="item.visual.customWidth" placeholder="宽"
            @focus="touchCustom" />
          <span class="times">×</span>
          <input class="input" type="number" v-model.number="item.visual.customHeight" placeholder="高"
            @focus="touchCustom" />
        </div>
        <button v-if="item.visual.ratio !== 'custom'" class="link-btn" @click="touchCustom">切换到自定义</button>
      </div>

      <div class="field">
        <label>图片间距 <span class="val">{{ item.visual.photoPadding }}</span></label>
        <input class="slider" type="range" min="0" max="60" step="2" v-model.number="item.visual.photoPadding" />
        <span class="hint">0 = 占满图片区域</span>
      </div>

      <h3 style="margin-top:22px">背景板</h3>
      <div class="switch">
        <span>启用背景板（票根衬底）</span>
        <input type="checkbox" v-model="item.visual.bgBoardEnabled" />
      </div>
      <template v-if="item.visual.bgBoardEnabled">
        <div class="field">
          <label>衬板比例</label>
          <div class="ratio-grid">
            <button
              v-for="r in BOARD_RATIOS"
              :key="r.v"
              class="chip"
              :class="{ active: (item.visual.bgBoardRatio || 'auto') === r.v }"
              @click="item.visual.bgBoardRatio = r.v"
            >{{ r.label }}</button>
          </div>
          <span class="hint">跟随票根=同比例等比放大；选 1:1 等可独立指定衬板比例</span>
        </div>
        <div class="field">
          <label>衬板颜色</label>
          <div class="ratio-grid">
            <button
              v-for="c in BOARD_COLORS"
              :key="c.v"
              class="chip"
              :class="{ active: item.visual.bgBoardColor === c.v }"
              @click="item.visual.bgBoardColor = c.v"
            >{{ c.label }}</button>
          </div>
        </div>
        <div class="field">
          <label>衬板边距 <span class="val">{{ Math.round(item.visual.bgBoardMargin * 100) }}%</span></label>
          <input class="slider" type="range" min="0.02" max="0.15" step="0.01" v-model.number="item.visual.bgBoardMargin" />
          <span class="hint">票根四周留白，突出整体</span>
        </div>
      </template>
    </template>
    <div v-else class="empty-hint">
      <p>导入图片后可独立调整该张票根</p>
    </div>

    <h3 style="margin-top:22px">条形码</h3>
    <div class="field">
      <label>条形码高度 <span class="val">×{{ settings.barcodeScale.toFixed(1) }}</span></label>
      <input class="slider" type="range" min="0.5" max="3" step="0.1" v-model.number="settings.barcodeScale" />
      <span class="hint">放大/缩小条形码高度，所有票根沿用并保留</span>
    </div>

    <h3 style="margin-top:22px">导出设置</h3>
    <div class="field">
      <label>格式</label>
      <div class="ratio-grid">
        <button class="chip" :class="{ active: settings.exportFormat === 'png' }"
          @click="settings.exportFormat = 'png'">PNG</button>
        <button class="chip" :class="{ active: settings.exportFormat === 'jpg' }"
          @click="settings.exportFormat = 'jpg'">JPG</button>
      </div>
    </div>
    <div class="field">
      <label>清晰度</label>
      <div class="ratio-grid">
        <button class="chip" :class="{ active: settings.exportScale === 1 }"
          @click="settings.exportScale = 1">1x</button>
        <button class="chip" :class="{ active: settings.exportScale === 2 }"
          @click="settings.exportScale = 2">2x</button>
        <button class="chip" :class="{ active: settings.exportScale === 3 }"
          @click="settings.exportScale = 3">3x</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.empty-hint {
  color: var(--text-faint);
  font-size: 13px;
  text-align: center;
  padding: 30px 0;
}
.ratio-grid { display: flex; flex-wrap: wrap; gap: 6px; }
.custom-size { display: flex; gap: 6px; align-items: center; }
.times { color: var(--text-faint); }
.link-btn {
  margin-top: 6px;
  background: none;
  border: none;
  color: var(--accent);
  font-size: 12px;
  padding: 0;
  cursor: pointer;
}
.link-btn:hover { text-decoration: underline; }
.val { color: var(--accent); font-weight: 600; }
.hint { display: block; margin-top: 4px; font-size: 11px; color: var(--text-faint); }
.slider {
  width: 100%;
  -webkit-appearance: none;
  height: 4px;
  border-radius: 4px;
  background: var(--border-strong);
  outline: none;
}
.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--accent);
  cursor: pointer;
}
.color-input {
  width: 100%;
  height: 36px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-elevated);
  cursor: pointer;
  padding: 2px;
}
</style>