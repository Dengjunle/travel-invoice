<script setup lang="ts">
import { computed } from 'vue'
import { useBatch } from '../../stores/useBatch'

const {
  currentItem,
  settings,
  updateField,
  updateVisibility,
  syncLocationToBatch,
  reshuffleColors,
  setColorLocked,
  setPrimaryColor,
} = useBatch()

const item = computed(() => currentItem.value)

const datePlaceholder = computed(() => {
  if (!item.value) return '导入后自动读取'
  if (item.value.exif.dateSource === 'file') return `${item.value.exif.date ?? ''}（文件时间）`
  return item.value.exif.date ?? '未知'
})

const devicePlaceholder = computed(() => item.value?.exif.device ?? '未知设备')

const colors = computed(() => item.value?.colors)
const palette = computed(() => colors.value?.palette ?? [])
</script>

<template>
  <div v-if="!item" class="empty-hint">
    <p>导入图片后在此查看与编辑信息</p>
  </div>

  <div v-else>
    <h3>图片信息</h3>

    <div class="field">
      <label>
        <span>拍摄日期</span>
        <input type="checkbox" :checked="item.visible.date"
          @change="updateVisibility('date', ($event.target as HTMLInputElement).checked)" />
      </label>
      <input class="input" type="text" :value="item.fields.date" :placeholder="datePlaceholder"
        @input="updateField('date', ($event.target as HTMLInputElement).value)" />
    </div>

    <div class="field">
      <label>
        <span>设备名称</span>
        <input type="checkbox" :checked="item.visible.device"
          @change="updateVisibility('device', ($event.target as HTMLInputElement).checked)" />
      </label>
      <input class="input" type="text" :value="item.fields.device" :placeholder="devicePlaceholder"
        @input="updateField('device', ($event.target as HTMLInputElement).value)" />
    </div>

    <div class="field">
      <label>
        <span>自定义位置</span>
        <input type="checkbox" :checked="item.visible.location"
          @change="updateVisibility('location', ($event.target as HTMLInputElement).checked)" />
      </label>
      <input class="input" type="text" :value="item.fields.location" placeholder="如：厦门·鼓浪屿"
        @input="updateField('location', ($event.target as HTMLInputElement).value)" />
      <button class="link-btn" @click="syncLocationToBatch">同步位置到全部</button>
    </div>

    <div class="field">
      <label>
        <span>票根编码</span>
        <input type="checkbox" :checked="item.visible.code"
          @change="updateVisibility('code', ($event.target as HTMLInputElement).checked)" />
      </label>
      <input class="input" type="text" :value="item.fields.code" placeholder="TR-260705-XXXX"
        @input="updateField('code', ($event.target as HTMLInputElement).value)" />
    </div>

    <h3 style="margin-top:22px">主题色</h3>
    <div v-if="item.processing && !colors" class="processing-hint">正在提取主题色…</div>
    <template v-else-if="colors">
      <p class="hint-text">点击色块选择主色（背景与文字配色将自动适配）</p>
      <div class="palette-row">
        <button
          v-for="(c, i) in palette"
          :key="i"
          class="swatch"
          :class="{ active: c === colors.primary }"
          :style="{ background: c }"
          :title="c + (c === colors.primary ? '（当前主色）' : '')"
          @click="setPrimaryColor(c)"
        />
      </div>
      <div class="color-hex">主色 {{ colors.primary }} · 辅助 {{ colors.secondary }}</div>
      <div class="color-actions">
        <button class="btn" @click="reshuffleColors()" :disabled="item.colorLocked">换一组配色</button>
        <button class="btn" @click="setColorLocked(!item.colorLocked)">
          {{ item.colorLocked ? '已锁定' : '锁定' }}
        </button>
      </div>
    </template>
  </div>

  <div class="font-section">
    <h3 style="margin-top:22px">文字样式</h3>
    <div class="field">
      <label>文字大小 <span class="val">{{ settings.fontSize }}px</span></label>
      <input class="slider" type="range" min="20" max="60" step="1" v-model.number="settings.fontSize" />
      <span class="hint">统一文字大小（px），所有票根沿用并保留</span>
    </div>
    <div class="field">
      <label>文字颜色</label>
      <div class="ratio-grid">
        <button class="chip" :class="{ active: settings.fontColorMode === 'theme' }"
          @click="settings.fontColorMode = 'theme'">主题色</button>
        <button class="chip" :class="{ active: settings.fontColorMode === 'custom' }"
          @click="settings.fontColorMode = 'custom'">自定义</button>
      </div>
      <span class="hint">主题色=每张票根各自的主色；自定义=统一指定颜色</span>
    </div>
    <div v-if="settings.fontColorMode === 'custom'" class="field">
      <input class="color-input" type="color" v-model="settings.fontColor" />
    </div>
  </div>
</template>

<style scoped>
.empty-hint {
  color: var(--text-faint);
  font-size: 13px;
  text-align: center;
  padding: 40px 0;
}
.field label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--text-dim);
  margin-bottom: 6px;
}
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
.processing-hint { color: var(--text-faint); font-size: 13px; }
.hint-text { margin: 0 0 8px; font-size: 12px; color: var(--text-faint); }
.palette-row { display: flex; flex-wrap: wrap; gap: 8px; }
.swatch {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-sm);
  border: 2px solid var(--border-strong);
  cursor: pointer;
  transition: 0.15s;
  padding: 0;
}
.swatch:hover { transform: scale(1.1); }
.swatch.active {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-soft);
}
.color-hex {
  margin-top: 10px;
  font-size: 11px;
  font-family: monospace;
  color: var(--text-dim);
}
.color-actions {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}
.color-actions .btn { flex: 1; font-size: 12px; padding: 6px; }
.font-section { margin-top: 4px; }
.val { color: var(--accent); font-weight: 600; }
.hint { display: block; margin-top: 4px; font-size: 11px; color: var(--text-faint); }
.ratio-grid { display: flex; flex-wrap: wrap; gap: 6px; }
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