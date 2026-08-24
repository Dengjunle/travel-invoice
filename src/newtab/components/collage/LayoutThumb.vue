<script setup lang="ts">
import { computed } from 'vue'
import { placeLayout, type LayoutDef } from '../../../collage/layouts'

const props = defineProps<{ layout: LayoutDef }>()
const placed = computed(() => placeLayout(props.layout))
</script>

<template>
  <div
    class="thumb"
    :style="{
      gridTemplateRows: `repeat(${placed.rows}, 1fr)`,
      gridTemplateColumns: `repeat(${placed.cols}, 1fr)`,
    }"
  >
    <span
      v-for="c in placed.cells"
      :key="c.index"
      :style="{
        gridArea: `${c.row} / ${c.col} / span ${c.rowSpan} / span ${c.colSpan}`,
      }"
    />
  </div>
</template>

<style scoped>
.thumb {
  display: grid;
  gap: 2px;
  width: 100%;
  aspect-ratio: 1 / 1;
}
.thumb span {
  background: currentColor;
  border-radius: 2px;
  opacity: 0.55;
}
</style>
