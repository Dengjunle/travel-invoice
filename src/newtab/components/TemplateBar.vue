<script setup lang="ts">
import { useBatch } from '../../stores/useBatch'
import { TEMPLATES } from '../../templates'

const { visual, setTemplate } = useBatch()
</script>

<template>
  <div class="template-bar">
    <button
      v-for="t in TEMPLATES"
      :key="t.id"
      class="chip"
      :class="{ active: visual?.template === t.id }"
      :title="t.name"
      :disabled="!visual"
      @click="setTemplate(t.id)"
    >{{ t.name }}</button>
  </div>
</template>

<style scoped>
.template-bar { display: flex; gap: 6px; }
.chip:disabled { opacity: 0.4; cursor: not-allowed; }
</style>