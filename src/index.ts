/**
 * @ldesign/gantt - 企业级甘特图组件
 * 主入口文件
 */

// 导出核心类
export { GanttChart, createGantt } from './core/gantt-chart';
export { TaskManager } from './core/task-manager';
export { ResourceManager } from './core/resource-manager';

// 导出算法
export { CPMCalculator } from './algorithms/cpm';

// 导出渲染器
export { BaseRenderer } from './renderers/base-renderer';
export { SVGRenderer } from './renderers/svg-renderer';
export { CanvasRenderer } from './renderers/canvas-renderer';
export { HybridRenderer } from './renderers/hybrid-renderer';

// 导出导出器
export { PngExporter } from './exporters/png-exporter';
export { PdfExporter } from './exporters/pdf-exporter';

// 导出工具函数
export * from './utils/helpers';
export * from './utils/date-utils';

// 导出所有类型
export * from './types';

/**
 * 默认导出
 */
export default {
  GanttChart,
  createGantt,
  TaskManager,
  ResourceManager,
  CPMCalculator,
};
