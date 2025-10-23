/**
 * React 适配器入口
 */

// 组件导出
export { GanttChart, default } from './components/GanttChart';
export type { GanttChartProps, GanttChartRef } from './components/GanttChart';

// Hook 导出
export { useGantt } from './hooks/useGantt';
export type { UseGanttOptions, UseGanttReturn } from './hooks/useGantt';

// 重新导出核心类型
export type {
  GanttConfig,
  Task,
  TaskCreate,
  TaskUpdate,
  Dependency,
  DependencyCreate,
  Milestone,
  Resource,
  CPMResult,
  TimeScale,
  RenderType,
} from '../../types';

// 重新导出核心类（用于高级用法）
export { GanttChart as GanttChartCore, createGantt } from '../../core/gantt-chart';

