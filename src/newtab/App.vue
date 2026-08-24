<script setup lang="ts">
import { ref, watch } from 'vue'
import TemplateBar from './components/TemplateBar.vue'
import TicketWorkbench from './components/TicketWorkbench.vue'
import CollageWorkbench from './components/collage/CollageWorkbench.vue'

type ModuleKey = 'ticket' | 'collage'

const MODULES = [
  { key: 'ticket', label: '票根卡片', icon: '🎫' },
  { key: 'collage', label: '拼图', icon: '🧩' },
] as const

const MODULE_KEY = 'travel-invoice:module'

function loadModule(): ModuleKey {
  const saved = localStorage.getItem(MODULE_KEY)
  return saved === 'collage' ? 'collage' : 'ticket'
}

const activeModule = ref<ModuleKey>(loadModule())

watch(activeModule, (v) => {
  try {
    localStorage.setItem(MODULE_KEY, v)
  } catch {
    /* 忽略存储异常 */
  }
})
</script>

<template>
  <div class="workbench">
    <header class="topbar">
      <div class="brand">
        <span class="logo">T</span>
        <span>旅游票根卡片生成器</span>
      </div>

      <nav class="module-tabs">
        <button
          v-for="m in MODULES"
          :key="m.key"
          :class="{ active: activeModule === m.key }"
          @click="activeModule = m.key"
        >
          <span class="ico">{{ m.icon }}</span>{{ m.label }}
        </button>
      </nav>

      <div class="spacer" />
      <TemplateBar v-if="activeModule === 'ticket'" />
    </header>

    <TicketWorkbench v-if="activeModule === 'ticket'" />
    <CollageWorkbench v-else />
  </div>
</template>

<style scoped>
.module-tabs {
  display: flex;
  gap: 3px;
  padding: 3px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-strong);
  border-radius: 999px;
}
.module-tabs button {
  display: flex;
  align-items: center;
  gap: 5px;
  border: 0;
  background: transparent;
  color: var(--text-dim);
  font-size: 13px;
  padding: 6px 14px;
  border-radius: 999px;
  transition: 0.15s;
}
.module-tabs button:hover {
  color: var(--text);
}
.module-tabs button.active {
  background: var(--accent);
  color: #1a1a1a;
  font-weight: 600;
}
.module-tabs .ico {
  font-size: 13px;
}
</style>
