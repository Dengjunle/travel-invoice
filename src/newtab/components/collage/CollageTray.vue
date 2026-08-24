<script setup lang="ts">
import { ref } from 'vue'
import { useCollage } from '../../../collage/useCollage'

const {
  mode,
  photos,
  usedPhotoIds,
  cells,
  assignToCell,
  removePhoto,
  movePhoto,
  showToast,
} = useCollage()

const dragFrom = ref<number | null>(null)

function onDragStart(index: number, e: DragEvent) {
  dragFrom.value = index
  e.dataTransfer?.setData('text/collage-photo', photos[index].id)
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'copyMove'
}

function onDrop(index: number, e: DragEvent) {
  e.preventDefault()
  if (dragFrom.value === null) return
  movePhoto(dragFrom.value, index)
  dragFrom.value = null
}

function onClick(index: number) {
  if (mode.value === 'stitch') return
  const empty = cells.value.findIndex((c) => !c)
  if (empty === -1) {
    showToast('没有空单元格了，换个布局或先移除一张')
    return
  }
  assignToCell(empty, photos[index].id)
}
</script>

<template>
  <div class="cg-tray">
    <div class="tray-label">
      素材 {{ photos.length }}
      <span v-if="mode === 'layout'" class="sub">点击放入空位 · 可拖到格子里</span>
      <span v-else class="sub">拖动调整拼接顺序</span>
    </div>
    <div class="tray-list">
      <div
        v-for="(p, i) in photos"
        :key="p.id"
        class="tray-item"
        :class="{ used: mode === 'layout' && usedPhotoIds.has(p.id) }"
        :title="p.name"
        draggable="true"
        @dragstart="onDragStart(i, $event)"
        @dragover.prevent
        @drop="onDrop(i, $event)"
        @click="onClick(i)"
      >
        <img :src="p.url" draggable="false" alt="" />
        <span v-if="mode === 'stitch'" class="idx">{{ i + 1 }}</span>
        <button class="del" title="移除素材" @click.stop="removePhoto(p.id)">×</button>
      </div>
      <p v-if="photos.length === 0" class="empty">还没有素材，把照片拖进画布即可</p>
    </div>
  </div>
</template>

<style scoped>
.cg-tray {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  flex: 1;
}
.tray-label {
  font-size: 12px;
  color: var(--text-dim);
  white-space: nowrap;
}
.tray-label .sub {
  display: block;
  font-size: 10px;
  color: var(--text-faint);
}
.tray-list {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 2px;
  flex: 1;
  min-width: 0;
}
.tray-item {
  position: relative;
  width: 56px;
  height: 56px;
  flex: 0 0 auto;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 2px solid var(--border-strong);
  cursor: pointer;
  transition: 0.15s;
}
.tray-item:hover {
  border-color: var(--accent);
}
.tray-item.used {
  opacity: 0.42;
}
.tray-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.tray-item .idx {
  position: absolute;
  left: 2px;
  bottom: 2px;
  background: rgba(0, 0, 0, 0.66);
  color: #fff;
  font-size: 10px;
  padding: 0 4px;
  border-radius: 4px;
}
.tray-item .del {
  position: absolute;
  right: 2px;
  top: 2px;
  width: 16px;
  height: 16px;
  border: 0;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.62);
  color: #fff;
  font-size: 11px;
  line-height: 1;
  display: none;
  place-items: center;
}
.tray-item:hover .del {
  display: grid;
}
.tray-item .del:hover {
  background: var(--danger);
}
.empty {
  margin: 0;
  align-self: center;
  font-size: 12px;
  color: var(--text-faint);
}
</style>
