/**
 * 任务类型定义
 */

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'todo' | 'in-progress' | 'completed' | 'blocked';

export interface Task {
  /** 任务唯一标识 */
  id: string;

  /** 任务名称 */
  name: string;

  /** 开始日期 */
  startDate: Date;

  /** 结束日期 */
  endDate: Date;

  /** 进度百分比 (0-100) */
  progress: number;

  /** 工作日持续时间 */
  duration: number;

  /** 父任务 ID */
  parent?: string;

  /** 子任务 ID 列表 */
  children?: string[];

  /** 分配的资源 ID 列表 */
  resources?: string[];

  /** 优先级 */
  priority?: TaskPriority;

  /** 任务状态 */
  status?: TaskStatus;

  /** 自定义颜色 */
  color?: string;

  /** 任务描述 */
  description?: string;

  /** 是否是关键路径上的任务 */
  isCritical?: boolean;

  /** 最早开始时间（CPM 计算） */
  earlyStart?: Date;

  /** 最早结束时间（CPM 计算） */
  earlyFinish?: Date;

  /** 最晚开始时间（CPM 计算） */
  lateStart?: Date;

  /** 最晚结束时间（CPM 计算） */
  lateFinish?: Date;

  /** 浮动时间（天数） */
  float?: number;

  /** 是否可折叠（父任务） */
  collapsible?: boolean;

  /** 是否已折叠 */
  collapsed?: boolean;

  /** 扩展元数据 */
  metadata?: Record<string, any>;
}

/**
 * 任务更新数据
 */
export type TaskUpdate = Partial<Omit<Task, 'id'>>;

/**
 * 任务创建数据
 */
export type TaskCreate = Omit<Task, 'id' | 'isCritical' | 'earlyStart' | 'earlyFinish' | 'lateStart' | 'lateFinish' | 'float'>;

