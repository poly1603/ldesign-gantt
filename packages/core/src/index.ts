/**
 * @ldesign/gantt-core - 企业级甘特图核心库
 * 主入口文件
 */

// 类型导出
export * from './types';

// 核心功能
export { GanttChart, createGantt } from './core/gantt-chart';
export { TaskManager } from './core/task-manager';
export { ResourceManager } from './core/resource-manager';
export { ResourceManagerEnhanced } from './core/resource-manager-enhanced';
export { VirtualScrollManager } from './core/virtual-scroll-manager';
export { RenderCache, BatchUpdateManager } from './core/render-cache';
export { UndoRedoManager } from './core/undo-redo-manager';

// 算法
export { CPMCalculator } from './algorithms/cpm';
export { AutoScheduler } from './algorithms/auto-schedule';

// 功能模块
export { WBSManager } from './features/wbs';
export { BaselineManager } from './features/baseline';

// 交互
export { DragDropManager } from './interactions/drag-drop-enhanced';

// 渲染器
export { BaseRenderer } from './renderers/base-renderer';
export { SVGRenderer } from './renderers/svg-renderer';
export { CanvasRenderer } from './renderers/canvas-renderer';
export { HybridRenderer } from './renderers/hybrid-renderer';
export { HybridRendererV2 } from './renderers/hybrid-renderer-v2';

// 导出器
export { PngExporter } from './exporters/png-exporter';
export { PdfExporter } from './exporters/pdf-exporter';
export { ExcelExporter } from './exporters/excel-exporter';

// 性能测试
export { PerformanceTest } from './performance/performance-test';

// 工具函数
export * from './utils/helpers';
export * from './utils/date-utils';

/**
 * 默认导出 - 包含最常用的功能
 */
export default {
  createGantt,
  GanttChart,
  TaskManager,
  ResourceManager,
  ResourceManagerEnhanced,
  CPMCalculator,
  AutoScheduler,
  WBSManager,
  BaselineManager,
};