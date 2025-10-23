/**
 * Vue 3 适配器入口
 */

import type { App, Plugin } from 'vue';
import GanttChartComponent from './components/GanttChart.vue';

// 组件导出
export { default as GanttChart } from './components/GanttChart.vue';

// Composable 导出
export { useGantt } from './composables/useGantt';
export type { UseGanttOptions, UseGanttReturn } from './composables/useGantt';

// 插件配置
export interface GanttPluginOptions {
  /** 默认配置 */
  defaultConfig?: any;

  /** 组件名称 */
  componentName?: string;
}

// Vue 插件
export const GanttPlugin: Plugin = {
  install(app: App, options: GanttPluginOptions = {}) {
    const {
      defaultConfig = {},
      componentName = 'GanttChart',
    } = options;

    // 注册组件
    app.component(componentName, GanttChartComponent);

    // 提供默认配置
    app.provide('gantt-default-config', defaultConfig);

    // 全局属性
    app.config.globalProperties.$gantt = {
      defaultConfig,
    };
  },
};

// 默认导出插件
export default GanttPlugin;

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

