/**
 * Vue 3 适配器导出
 */

export { default as GanttChart } from './components/GanttChart.vue';
export { useGantt } from './composables/useGantt';
export type { UseGanttOptions, UseGanttReturn } from './composables/useGantt';

// 重新导出 core 类型
export type {
  Task,
  Dependency,
  Milestone,
  Resource,
  GanttConfig,
  CPMResult,
} from '@ldesign/gantt-core';