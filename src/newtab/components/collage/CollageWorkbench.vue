<script setup lang="ts">
import { ref } from 'vue'
import { useCollage } from '../../../collage/useCollage'
import CollageLeftPanel from './CollageLeftPanel.vue'
import CollageRightPanel from './CollageRightPanel.vue'
import CollageCanvas from './CollageCanvas.vue'
import CollageTray from './CollageTray.vue'

const { mode, shuffle, clearAll, photos, filledCount, currentLayout, toast, addFiles } = useCollage()

// 全局拖入：任何位置松手都能追加素材
const dragOver = ref(false)
let dragCounter = 0
function onDragEnter(e: DragEvent) {
  if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return
  dragCounter++
  dragOver.value = true
}
function onDragLeave() {
  dragCounter = Math.max(0, dragCounter - 1)
  if (dragCounter === 0) dragOver.value = false
}
function onDrop(e: DragEvent) {
  dragCounter = 0
  if (!dragOver.value) return
  dragOver.value = false
  const files = e.dataTransfer?.files
  if (files?.length) {
    e.preventDefault()
    addFiles(files)
  }
}
</script>

<template>
  <div
    class="cg-root"
    @dragenter.prevent="onDragEnter"
    @dragleave.prevent="onDragLeave"
    @dragover.prevent
    @drop="onDrop"
  >
    <div class="workspace">
      <aside class="panel"><CollageLeftPanel /></aside>

      <main class="cg-center">
        <div class="cg-toolbar">
          <div class="left">
            <span class="badge">
              {{ mode === 'layout' ? `${filledCount} / ${currentLayout.count} 格已填充` : `${photos.length} 张待拼接` }}
            </span>
          </div>
          <div class="right">
            <button class="btn" :disabled="photos.length === 0" @click="shuffle">随机排列</button>
            <button class="btn danger" :disabled="photos.length === 0" @click="clearAll">清空</button>
          </div>
        </div>

        <CollageCanvas />

        <p class="cg-hint">
          <strong>提示：</strong>拖动图片到别的格子可交换，按住 <kbd>Alt</kbd> 拖动可平移，
          选中格子后滚轮缩放、方向键微调，双击复位。
        </p>
      </main>

      <aside class="panel"><CollageRightPanel /></aside>
    </div>

    <footer class="bottombar">
      <CollageTray />
    </footer>

    <div v-if="dragOver" class="drop-overlay">
      <div class="drop-card">
        <div class="dz-icon">🧩</div>
        <p class="dz-title">松开以添加到拼图</p>
        <p class="dz-sub">支持一次拖入多张</p>
      </div>
    </div>

    <transition name="toast">
      <div v-if="toast" class="cg-toast">{{ toast }}</div>
    </transition>
  </div>
</template>

<style scoped>
.cg-root {
  display: grid;
  grid-template-rows: 1fr auto;
  min-height: 0;
  overflow: hidden;
}
.cg-center {
  background: var(--bg);
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.cg-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
}
.cg-toolbar .right {
  display: flex;
  gap: 6px;
}
.badge {
  font-size: 12px;
  color: var(--text-dim);
}
.btn.danger:hover {
  border-color: var(--danger);
  color: var(--danger);
}
.cg-hint {
  margin: 0;
  padding: 8px 14px 10px;
  font-size: 11px;
  line-height: 1.6;
  color: var(--text-faint);
  border-top: 1px solid var(--border);
}
.cg-hint kbd {
  background: var(--bg-elevated);
  border: 1px solid var(--border-strong);
  border-radius: 3px;
  padding: 0 4px;
  font-size: 10px;
}

.drop-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 17, 21, 0.82);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}
.drop-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 48px 80px;
  border: 3px dashed var(--accent);
  border-radius: 20px;
  background: var(--accent-soft);
  text-align: center;
}
.dz-icon {
  font-size: 52px;
}
.dz-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: var(--text);
}
.dz-sub {
  margin: 0;
  font-size: 13px;
  color: var(--text-dim);
}

.cg-toast {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 1000;
  background: var(--bg-elevated);
  border: 1px solid var(--accent);
  color: var(--text);
  font-size: 13px;
  padding: 9px 16px;
  border-radius: 999px;
  box-shadow: var(--shadow);
}
.toast-enter-active,
.toast-leave-active {
  transition: 0.22s;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
