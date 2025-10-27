/**
 * React 适配器导出
 */

export { GanttChart } from './components/GanttChart';
export type { GanttChartProps, GanttChartRef } from './components/GanttChart';
export { useGantt } from './hooks/useGantt';
export type { UseGanttOptions, UseGanttReturn } from './hooks/useGantt';

// 重新导出 core 类型
export type {
  Task,
  Dependency,
  Milestone,
  Resource,
  GanttConfig,
  CPMResult,
} from '@ldesign/gantt-core';