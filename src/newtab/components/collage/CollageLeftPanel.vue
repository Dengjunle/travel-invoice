<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCollage } from '../../../collage/useCollage'
import { groupedLayouts } from '../../../collage/layouts'
import LayoutThumb from './LayoutThumb.vue'

const { mode, setMode, layoutId, setLayout, stitchDirection, photos, addFiles, fillEmptyCells } =
  useCollage()

const groups = groupedLayouts()
const filter = ref<number | 'all'>('all')
const fileInput = ref<HTMLInputElement | null>(null)

const visibleGroups = computed(() =>
  filter.value === 'all' ? groups : groups.filter((g) => g.count === filter.value),
)

function onPick() {
  fileInput.value?.click()
}
function onChange(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.length) addFiles(input.files)
  input.value = ''
}
</script>

<template>
  <div class="cg-left">
    <div class="mode-switch">
      <button :class="{ active: mode === 'layout' }" @click="setMode('layout')">布局拼图</button>
      <button :class="{ active: mode === 'stitch' }" @click="setMode('stitch')">长图拼接</button>
    </div>

    <!-- 布局模式 -->
    <template v-if="mode === 'layout'">
      <h3>布局选择</h3>
      <div class="count-filter">
        <button class="mini" :class="{ active: filter === 'all' }" @click="filter = 'all'">全部</button>
        <button
          v-for="g in groups"
          :key="g.count"
          class="mini"
          :class="{ active: filter === g.count }"
          @click="filter = g.count"
        >{{ g.count }}</button>
      </div>

      <div v-for="g in visibleGroups" :key="g.count" class="layout-group">
        <div class="group-title">{{ g.count }} 张</div>
        <div class="layout-grid">
          <button
            v-for="l in g.list"
            :key="l.id"
            class="layout-item"
            :class="{ active: layoutId === l.id }"
            :title="`${l.count} 张 · ${l.id}`"
            @click="setLayout(l.id)"
          >
            <LayoutThumb :layout="l" />
          </button>
        </div>
      </div>
    </template>

    <!-- 长图拼接模式 -->
    <template v-else>
      <h3>拼接设置</h3>
      <div class="field">
        <label>拼接方向</label>
        <div class="two-col">
          <button
            class="chip"
            :class="{ active: stitchDirection === 'horizontal' }"
            @click="stitchDirection = 'horizontal'"
          >横向</button>
          <button
            class="chip"
            :class="{ active: stitchDirection === 'vertical' }"
            @click="stitchDirection = 'vertical'"
          >竖向</button>
        </div>
      </div>
      <div class="field">
        <label>选择图片</label>
        <button class="btn full" @click="onPick">点击选择或拖入图片</button>
      </div>
      <p class="tip">
        横向拼接会统一高度、竖向拼接会统一宽度，按原图最小边输出，不会放大失真。拖动下方素材条可调整顺序。
      </p>
      <p class="tip">当前素材：{{ photos.length }} 张</p>
    </template>

    <div v-if="mode === 'layout'" class="left-footer">
      <button class="btn full" @click="onPick">添加图片</button>
      <button class="btn full" @click="fillEmptyCells">填充空位</button>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept="image/jpeg,image/png,image/webp,image/gif,image/bmp"
      multiple
      hidden
      @change="onChange"
    />
  </div>
</template>

<style scoped>
.cg-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mode-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 3px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  margin-bottom: 16px;
}
.mode-switch button {
  border: 0;
  background: transparent;
  color: var(--text-dim);
  font-size: 13px;
  padding: 7px 0;
  border-radius: 4px;
  transition: 0.15s;
}
.mode-switch button.active {
  background: var(--accent);
  color: #1a1a1a;
  font-weight: 600;
}

.count-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 14px;
}
.mini {
  background: var(--bg-elevated);
  border: 1px solid var(--border-strong);
  color: var(--text-dim);
  border-radius: 4px;
  font-size: 11px;
  min-width: 26px;
  padding: 3px 6px;
}
.mini.active {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent);
}

.layout-group {
  margin-bottom: 14px;
}
.group-title {
  font-size: 11px;
  color: var(--text-faint);
  margin-bottom: 6px;
}
.layout-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
.layout-item {
  background: var(--bg-elevated);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 5px;
  color: var(--text-faint);
  transition: 0.15s;
}
.layout-item:hover {
  border-color: var(--accent);
  color: var(--text-dim);
}
.layout-item.active {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.btn.full {
  width: 100%;
}
.left-footer {
  display: grid;
  gap: 6px;
  margin-top: 6px;
}
.tip {
  font-size: 11px;
  line-height: 1.6;
  color: var(--text-faint);
  margin: 8px 0 0;
}
</style>
