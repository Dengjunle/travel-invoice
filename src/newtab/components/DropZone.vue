<script setup lang="ts">
import { ref } from 'vue'
import { useBatch } from '../../stores/useBatch'

const { addFiles } = useBatch()
const dragOver = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

function onDrop(e: DragEvent) {
  dragOver.value = false
  const files = e.dataTransfer?.files
  if (files && files.length) addFiles(files)
}

function onPick() {
  fileInput.value?.click()
}

function onChange(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files && input.files.length) addFiles(input.files)
  input.value = '' // 允许重复选择同一文件
}
</script>

<template>
  <div
    class="dropzone"
    :class="{ active: dragOver }"
    @dragover.prevent="dragOver = true"
    @dragleave.prevent="dragOver = false"
    @drop.prevent="onDrop"
    @click="onPick"
  >
    <div class="dz-icon">🖼️</div>
    <p class="dz-title">把旅行照片拖到这里</p>
    <p class="dz-sub">支持 JPG / PNG / WEBP，单张 ≤ 50MB，可一次拖入多张</p>
    <button class="btn btn-primary" @click.stop="onPick">点击选择图片</button>
    <input
      ref="fileInput"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple
      hidden
      @change="onChange"
    />
  </div>
</template>

<style scoped>
.dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  text-align: center;
  padding: 56px 72px;
  border: 2px dashed var(--border-strong);
  border-radius: 16px;
  color: var(--text-dim);
  cursor: pointer;
  transition: 0.18s;
  max-width: 520px;
}
.dropzone:hover,
.dropzone.active {
  border-color: var(--accent);
  background: var(--accent-soft);
}
.dz-icon {
  font-size: 48px;
}
.dz-title {
  margin: 4px 0 0;
  font-size: 17px;
  font-weight: 600;
  color: var(--text);
}
.dz-sub {
  margin: 0 0 6px;
  font-size: 13px;
}
</style>