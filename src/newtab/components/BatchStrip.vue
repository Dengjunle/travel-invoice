<script setup lang="ts">
import { useBatch } from '../../stores/useBatch'

const { items, currentIndex, selectItem, removeItem, clearAll, addFiles } = useBatch()

let dragFrom = -1
function onDragStart(i: number) { dragFrom = i }
function onDrop(i: number) {
  // 简单交换位置排序
  if (dragFrom >= 0 && dragFrom !== i) {
    const { moveItem } = useBatch()
    moveItem(dragFrom, i)
  }
  dragFrom = -1
}
</script>

<template>
  <div class="batch-strip">
    <button class="add-btn" title="追加图片" @click="($refs.fileInput as HTMLInputElement).click()">＋</button>
    <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
      @change="(e:any)=>{ if(e.target.files.length) addFiles(e.target.files); e.target.value='' }" />

    <template v-if="items.length === 0">
      <span class="batch-hint">暂无图片，拖入或选择后在此处管理批次</span>
    </template>

    <template v-else>
      <div class="thumbs">
        <div
          v-for="(item, i) in items"
          :key="item.id"
          class="thumb"
          :class="{ active: i === currentIndex, processing: item.processing }"
          draggable="true"
          @click="selectItem(i)"
          @dragstart="onDragStart(i)"
          @drop.prevent="onDrop(i)"
          @dragover.prevent
        >
          <img :src="item.imageUrl" :alt="'图片' + (i + 1)" />
          <span class="thumb-idx">{{ i + 1 }}</span>
          <button class="thumb-del" title="移除" @click.stop="removeItem(i)">×</button>
        </div>
      </div>
      <button class="btn" @click="clearAll">清空</button>
    </template>
  </div>
</template>

<style scoped>
.batch-strip {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  overflow: hidden;
}
.add-btn {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-sm);
  border: 1px dashed var(--border-strong);
  background: var(--bg-elevated);
  color: var(--text-dim);
  font-size: 20px;
  transition: 0.15s;
}
.add-btn:hover { border-color: var(--accent); color: var(--accent); }
.thumbs {
  flex: 1;
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 2px;
}
.thumb {
  position: relative;
  flex-shrink: 0;
  width: 56px;
  height: 56px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 2px solid transparent;
  cursor: pointer;
  background: var(--bg-elevated);
}
.thumb.active { border-color: var(--accent); }
.thumb.processing::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.4);
}
.thumb img { width: 100%; height: 100%; object-fit: cover; }
.thumb-idx {
  position: absolute;
  bottom: 2px;
  left: 3px;
  font-size: 10px;
  color: #fff;
  text-shadow: 0 1px 2px rgba(0,0,0,0.8);
}
.thumb-del {
  position: absolute;
  top: 1px;
  right: 1px;
  width: 16px;
  height: 16px;
  border: none;
  border-radius: 50%;
  background: rgba(0,0,0,0.6);
  color: #fff;
  font-size: 12px;
  line-height: 1;
  display: none;
}
.thumb:hover .thumb-del { display: block; }
.batch-hint { font-size: 13px; color: var(--text-faint); }
</style>