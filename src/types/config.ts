/**
 * 甘特图配置类型定义
 */

import type { Task } from './task';
import type { Dependency } from './dependency';
import type { Milestone } from './milestone';
import type { Resource } from './resource';

/**
 * 时间刻度类型
 */
export type TimeScale = 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';

/**
 * 渲染类型
 */
export type RenderType = 'svg' | 'canvas' | 'hybrid';

/**
 * 主题类型
 */
export type ThemeType = 'light' | 'dark';

/**
 * 颜色方案
 */
export interface ColorScheme {
  /** 主要颜色 */
  primary?: string;

  /** 成功颜色 */
  success?: string;

  /** 警告颜色 */
  warning?: string;

  /** 危险颜色 */
  danger?: string;

  /** 关键路径颜色 */
  critical?: string;

  /** 背景颜色 */
  background?: string;

  /** 网格线颜色 */
  grid?: string;

  /** 今日线颜色 */
  today?: string;

  /** 周末颜色 */
  weekend?: string;

  /** 文本颜色 */
  text?: string;

  /** 边框颜色 */
  border?: string;
}

/**
 * 甘特图主题
 */
export interface GanttTheme {
  /** 主题名称 */
  name: string;

  /** 颜色方案 */
  colors: ColorScheme;

  /** 字体 */
  fontFamily?: string;

  /** 字体大小 */
  fontSize?: number;

  /** 任务条高度 */
  taskHeight?: number;

  /** 任务条圆角 */
  taskBorderRadius?: number;
}

/**
 * 甘特图配置
 */
export interface GanttConfig {
  /** 任务列表 */
  tasks: Task[];

  /** 依赖关系列表 */
  dependencies?: Dependency[];

  /** 里程碑列表 */
  milestones?: Milestone[];

  /** 资源列表 */
  resources?: Resource[];

  // ============ 时间轴配置 ============

  /** 时间刻度 */
  timeScale?: TimeScale;

  /** 开始日期（自动计算如果未提供） */
  startDate?: Date;

  /** 结束日期（自动计算如果未提供） */
  endDate?: Date;

  /** 工作日（0-6，0=周日） */
  workingDays?: number[];

  /** 节假日列表 */
  holidays?: Date[];

  /** 每日工作小时数 */
  workHoursPerDay?: number;

  // ============ 渲染配置 ============

  /** 渲染类型 */
  renderType?: RenderType;

  /** 容器高度 */
  height?: number;

  /** 行高 */
  rowHeight?: number;

  /** 列宽（时间单位宽度） */
  columnWidth?: number;

  /** 左侧任务列表宽度 */
  sidebarWidth?: number;

  // ============ 功能开关 ============

  /** 启用任务拖拽 */
  enableDrag?: boolean;

  /** 启用任务调整大小 */
  enableResize?: boolean;

  /** 启用依赖创建 */
  enableDependencyCreate?: boolean;

  /** 启用虚拟滚动 */
  enableVirtualScroll?: boolean;

  /** 启用今日线 */
  enableTodayLine?: boolean;

  /** 启用网格线 */
  enableGridLines?: boolean;

  /** 启用任务进度显示 */
  enableProgress?: boolean;

  /** 启用关键路径高亮 */
  enableCriticalPath?: boolean;

  /** 启用基线对比 */
  enableBaseline?: boolean;

  // ============ 样式配置 ============

  /** 主题 */
  theme?: ThemeType | GanttTheme;

  /** 颜色方案 */
  colors?: ColorScheme;

  /** 自定义 CSS 类名 */
  className?: string;

  // ============ 交互配置 ============

  /** 是否只读 */
  readonly?: boolean;

  /** 拖拽吸附到网格 */
  snapToGrid?: boolean;

  /** 最小缩放级别 */
  minZoom?: TimeScale;

  /** 最大缩放级别 */
  maxZoom?: TimeScale;

  // ============ 回调函数 ============

  /** 任务点击回调 */
  onTaskClick?: (task: Task) => void;

  /** 任务双击回调 */
  onTaskDoubleClick?: (task: Task) => void;

  /** 任务更新回调 */
  onTaskUpdate?: (task: Task, changes: Partial<Task>) => void;

  /** 任务创建回调 */
  onTaskCreate?: (task: Task) => void;

  /** 任务删除回调 */
  onTaskDelete?: (taskId: string) => void;

  /** 依赖创建回调 */
  onDependencyCreate?: (dependency: Dependency) => void;

  /** 依赖删除回调 */
  onDependencyDelete?: (dependencyId: string) => void;

  /** 里程碑点击回调 */
  onMilestoneClick?: (milestone: Milestone) => void;

  /** 时间轴缩放回调 */
  onZoomChange?: (scale: TimeScale) => void;

  /** 日期范围变化回调 */
  onDateRangeChange?: (start: Date, end: Date) => void;

  /** 渲染完成回调 */
  onRenderComplete?: () => void;

  /** 错误回调 */
  onError?: (error: Error) => void;
}

/**
 * 视图盒子（可视区域）
 */
export interface ViewBox {
  /** X 偏移量 */
  x: number;

  /** Y 偏移量 */
  y: number;

  /** 宽度 */
  width: number;

  /** 高度 */
  height: number;
}

/**
 * 坐标点
 */
export interface Point {
  x: number;
  y: number;
}

/**
 * 矩形区域
 */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

