<script setup lang="ts">
import { ref } from 'vue'
import { useBatch } from '../stores/useBatch'
import { exportSingle } from '../lib/export'
import { exportBatch, type BatchProgress } from '../lib/batchExport'
import TemplateBar from './components/TemplateBar.vue'
import LeftPanel from './components/LeftPanel.vue'
import RightPanel from './components/RightPanel.vue'
import BatchStrip from './components/BatchStrip.vue'
import DropZone from './components/DropZone.vue'
import CardPreview from './components/CardPreview.vue'

const { items, currentItem, count, settings, addFiles } = useBatch()
const exporting = ref(false)
const batchProgress = ref<BatchProgress | null>(null)

// 全局拖拽：已有图片时也可继续拖入追加
const dragOver = ref(false)
let dragCounter = 0
function onDragEnter(e: DragEvent) {
  e.preventDefault()
  if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return
  dragCounter++
  dragOver.value = true
}
function onDragLeave(e: DragEvent) {
  e.preventDefault()
  dragCounter = Math.max(0, dragCounter - 1)
  if (dragCounter === 0) dragOver.value = false
}
function onDragOver(e: DragEvent) {
  e.preventDefault()
}
function onDrop(e: DragEvent) {
  e.preventDefault()
  dragCounter = 0
  dragOver.value = false
  const files = e.dataTransfer?.files
  if (files && files.length) addFiles(files)
}

async function exportCurrent() {
  if (!currentItem.value || exporting.value) return
  exporting.value = true
  try {
    await exportSingle(currentItem.value, settings)
  } catch (e) {
    console.error('[Export] 单张导出失败:', e)
  } finally {
    exporting.value = false
  }
}

async function exportAll() {
  if (items.length === 0 || exporting.value) return
  exporting.value = true
  batchProgress.value = { current: 0, total: items.length }
  try {
    await exportBatch([...items], settings, (p) => (batchProgress.value = p))
  } catch (e) {
    console.error('[Export] 批量导出失败:', e)
  } finally {
    exporting.value = false
    setTimeout(() => (batchProgress.value = null), 1500)
  }
}

const batchLabel = () => {
  if (exporting.value && batchProgress.value) {
    return `导出中 ${batchProgress.value.current}/${batchProgress.value.total}`
  }
  return `导出全部 (${count.value})`
}
</script>

<template>
  <div
    class="workbench"
    @dragenter="onDragEnter"
    @dragleave="onDragLeave"
    @dragover="onDragOver"
    @drop="onDrop"
  >
    <header class="topbar">
      <div class="brand">
        <span class="logo">T</span>
        <span>旅游票根卡片生成器</span>
      </div>
      <div class="spacer" />
      <TemplateBar />
    </header>

    <div class="workspace">
      <aside class="panel"><LeftPanel /></aside>

      <main class="center">
        <DropZone v-if="items.length === 0" />
        <CardPreview v-else-if="currentItem" />
      </main>

      <aside class="panel"><RightPanel /></aside>
    </div>

    <footer class="bottombar">
      <BatchStrip />
      <div class="export-actions">
        <button class="btn" :disabled="count === 0 || exporting" @click="exportCurrent">导出当前</button>
        <button class="btn btn-primary" :disabled="count === 0 || exporting" @click="exportAll">
          {{ batchLabel() }}
        </button>
      </div>
    </footer>

    <!-- 全局拖拽覆盖层 -->
    <div v-if="dragOver" class="drop-overlay">
      <div class="drop-card">
        <div class="dz-icon">🖼️</div>
        <p class="dz-title">松开以添加到批次</p>
        <p class="dz-sub">支持一次拖入多张</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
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
.dz-icon { font-size: 52px; }
.dz-title { margin: 0; font-size: 20px; font-weight: 700; color: var(--text); }
.dz-sub { margin: 0; font-size: 13px; color: var(--text-dim); }
</style>