/**
 * @ldesign/gantt 类型定义汇总
 */

export * from './task';
export * from './dependency';
export * from './milestone';
export * from './resource';
export * from './config';
export * from './cpm';
export * from './export';

// 扩展任务类型
export interface TaskExtended {
  // WBS 相关
  wbsCode?: string;
  deliverables?: string[];
  responsible?: string;

  // 成本相关
  cost?: number;
  actualCost?: number;
  budgetedCost?: number;

  // 资源相关
  resourceLoad?: number; // 资源负载百分比
  resourceConflicts?: string[]; // 资源冲突列表

  // 风险相关
  risk?: 'low' | 'medium' | 'high';
  riskMitigation?: string;

  // 基线相关
  baselineStartDate?: Date;
  baselineEndDate?: Date;
  baselineDuration?: number;
  scheduleVariance?: number; // 进度偏差

  // 自定义字段
  customFields?: Record<string, any>;
}

// 增强的甘特图配置
export interface GanttConfigEnhanced {
  // 性能优化
  enableVirtualScroll?: boolean;
  virtualScrollBufferSize?: number;
  enableRenderCache?: boolean;
  renderCacheSize?: number;
  batchUpdateDelay?: number;

  // 交互增强
  enableMultiSelect?: boolean;
  enableMagneticSnap?: boolean;
  snapThreshold?: number;
  enableDragPreview?: boolean;
  enableUndoRedo?: boolean;
  maxUndoHistory?: number;

  // 自动化功能
  enableAutoSchedule?: boolean;
  autoScheduleOptions?: {
    considerDependencies?: boolean;
    considerResources?: boolean;
    levelResources?: boolean;
    priorityWeight?: number;
  };

  // 分析功能
  enableResourceAnalysis?: boolean;
  enableCostTracking?: boolean;
  enableRiskManagement?: boolean;
  enableBaselineComparison?: boolean;

  // 导出增强
  exportOptions?: {
    excel?: {
      includeGanttChart?: boolean;
      includeResources?: boolean;
      includeWBS?: boolean;
      includeBaseline?: boolean;
    };
    pdf?: {
      pageSize?: 'A3' | 'A4' | 'letter';
      orientation?: 'portrait' | 'landscape';
      includeHeader?: boolean;
      includeFooter?: boolean;
    };
    msproject?: {
      version?: '2016' | '2019' | '2021';
      includeCustomFields?: boolean;
    };
  };

  // 本地化
  locale?: 'en' | 'zh-cn' | 'zh-tw' | 'ja' | 'ko';
  dateLocale?: string;
  translations?: Record<string, string>;

  // 协作功能
  enableCollaboration?: boolean;
  collaborationOptions?: {
    realtimeSync?: boolean;
    conflictResolution?: 'manual' | 'auto-merge' | 'last-write-wins';
    userColors?: Record<string, string>;
    showCursors?: boolean;
  };
}

// 甘特图事件
export interface GanttEvents {
  // 任务事件
  onTaskCreate?: (task: TaskExtended) => void;
  onTaskUpdate?: (task: TaskExtended, changes: Partial<TaskExtended>) => void;
  onTaskDelete?: (taskId: string) => void;
  onTaskMove?: (task: TaskExtended, oldDates: { start: Date; end: Date }) => void;
  onTaskResize?: (task: TaskExtended, oldDuration: number) => void;
  onTaskSelect?: (tasks: TaskExtended[]) => void;
  onTaskDoubleClick?: (task: TaskExtended) => void;
  onTaskRightClick?: (task: TaskExtended, event: MouseEvent) => void;

  // 依赖事件
  onDependencyCreate?: (dependency: Dependency) => void;
  onDependencyDelete?: (dependencyId: string) => void;
  onDependencyClick?: (dependency: Dependency) => void;

  // 资源事件
  onResourceAssign?: (taskId: string, resourceId: string) => void;
  onResourceRemove?: (taskId: string, resourceId: string) => void;
  onResourceConflict?: (conflicts: ResourceConflict[]) => void;

  // 视图事件
  onViewChange?: (view: 'day' | 'week' | 'month' | 'year') => void;
  onZoomChange?: (level: number) => void;
  onScroll?: (scrollTop: number, scrollLeft: number) => void;
  onFilter?: (filter: any) => void;

  // 分析事件
  onCriticalPathChange?: (criticalTasks: TaskExtended[]) => void;
  onBaselineSet?: (baselineId: string) => void;
  onProgressUpdate?: (overallProgress: number) => void;

  // 协作事件
  onUserJoin?: (userId: string, userInfo: any) => void;
  onUserLeave?: (userId: string) => void;
  onRemoteChange?: (change: any) => void;

  // 导出事件
  onExportStart?: (format: string) => void;
  onExportComplete?: (format: string, blob: Blob) => void;
  onExportError?: (format: string, error: Error) => void;
}

// 插件接口
export interface GanttPlugin {
  name: string;
  version: string;
  install: (gantt: any) => void;
  uninstall?: (gantt: any) => void;
  config?: Record<string, any>;
}

// 主题配置
export interface GanttTheme {
  name: string;
  colors: {
    primary: string;
    secondary: string;
    success: string;
    warning: string;
    danger: string;
    info: string;

    // 任务颜色
    taskDefault: string;
    taskCompleted: string;
    taskInProgress: string;
    taskDelayed: string;
    taskCritical: string;

    // 资源颜色
    resourceAvailable: string;
    resourceBusy: string;
    resourceOverloaded: string;

    // 背景和边框
    background: string;
    backgroundAlt: string;
    border: string;
    borderLight: string;

    // 文本
    text: string;
    textLight: string;
    textMuted: string;

    // 特殊元素
    todayLine: string;
    weekend: string;
    holiday: string;
    milestone: string;
    dependency: string;
    criticalPath: string;
  };

  fonts?: {
    family?: string;
    size?: number;
    weight?: number;
  };

  spacing?: {
    taskHeight?: number;
    taskPadding?: number;
    rowGap?: number;
    columnWidth?: number;
  };

  borders?: {
    radius?: number;
    width?: number;
    style?: string;
  };
}

// 过滤器配置
export interface GanttFilter {
  // 任务过滤
  taskIds?: string[];
  taskNames?: string[];
  taskStatuses?: string[];
  taskPriorities?: string[];

  // 日期过滤
  startDateFrom?: Date;
  startDateTo?: Date;
  endDateFrom?: Date;
  endDateTo?: Date;

  // 进度过滤
  progressMin?: number;
  progressMax?: number;

  // 资源过滤
  resourceIds?: string[];
  hasResourceConflicts?: boolean;

  // 关键路径过滤
  onlyC riticalPath ?: boolean;

// 自定义过滤函数
customFilter ?: (task: TaskExtended) => boolean;
}

// 排序配置
export interface GanttSort {
  field: 'name' | 'startDate' | 'endDate' | 'duration' | 'progress' | 'priority' | 'status';
  order: 'asc' | 'desc';
  customSort?: (a: TaskExtended, b: TaskExtended) => number;
}

// 分组配置
export interface GanttGroup {
  by: 'status' | 'priority' | 'resource' | 'parent' | 'custom';
  customGroup?: (task: TaskExtended) => string;
  collapsed?: string[]; // 折叠的分组
}

// 视图配置
export interface GanttView {
  name: string;
  type: 'gantt' | 'resource' | 'calendar' | 'network' | 'timeline';
  config: {
    timeScale?: 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';
    columns?: GanttColumn[];
    filter?: GanttFilter;
    sort?: GanttSort;
    group?: GanttGroup;
    zoom?: number;
  };
  isDefault?: boolean;
  isCustom?: boolean;
}

// 列配置
export interface GanttColumn {
  field: string;
  title: string;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  resizable?: boolean;
  sortable?: boolean;
  filterable?: boolean;
  editable?: boolean;
  visible?: boolean;
  fixed?: 'left' | 'right';
  formatter?: (value: any, task: TaskExtended) => string;
  editor?: 'text' | 'number' | 'date' | 'select' | 'custom';
  editorOptions?: any;
}

// API 响应类型
export interface GanttApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    timestamp: Date;
    version: string;
    requestId: string;
  };
}

// 导入选项
export interface GanttImportOptions {
  format: 'excel' | 'csv' | 'json' | 'msproject' | 'xml';
  mapping?: Record<string, string>; // 字段映射
  validation?: boolean; // 是否验证数据
  merge?: boolean; // 是否合并现有数据
  onProgress?: (progress: number) => void;
  onError?: (error: Error, row?: number) => void;
}

// 性能指标
export interface GanttPerformanceMetrics {
  renderTime: number; // 渲染时间（毫秒）
  frameRate: number; // 帧率
  memoryUsage: number; // 内存使用（MB）
  taskCount: number; // 任务数量
  visibleTasks: number; // 可见任务数量
  cacheHitRate: number; // 缓存命中率
  lastUpdate: Date; // 最后更新时间
}

// 协作消息类型
export interface GanttCollaborationMessage {
  type: 'cursor' | 'selection' | 'edit' | 'comment' | 'presence';
  userId: string;
  timestamp: Date;
  data: any;
}

// 资源冲突
export interface ResourceConflict {
  resourceId: string;
  resourceName: string;
  date: Date;
  conflictingTasks: string[];
  totalLoad: number;
  availableCapacity: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  suggestion?: string;
}