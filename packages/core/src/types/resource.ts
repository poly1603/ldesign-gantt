/**
 * 资源类型定义
 */

export type ResourceType = 'person' | 'equipment' | 'material';

export interface Resource {
  /** 资源唯一标识 */
  id: string;

  /** 资源名称 */
  name: string;

  /** 资源类型 */
  type: ResourceType;

  /** 每日工作容量（小时） */
  capacity?: number;

  /** 每日成本 */
  cost?: number;

  /** 资源描述 */
  description?: string;

  /** 资源颜色 */
  color?: string;

  /** 扩展元数据 */
  metadata?: Record<string, any>;
}

/**
 * 资源分配
 */
export interface ResourceAllocation {
  /** 资源 ID */
  resourceId: string;

  /** 任务 ID */
  taskId: string;

  /** 分配的工作量百分比 (0-100) */
  allocation: number;

  /** 分配的小时数 */
  hours?: number;
}

/**
 * 资源冲突
 */
export interface ResourceConflict {
  /** 资源 ID */
  resourceId: string;

  /** 冲突的任务 ID 列表 */
  taskIds: string[];

  /** 冲突日期 */
  date: Date;

  /** 超载百分比 */
  overload: number;
}

/**
 * 资源负载数据
 */
export interface ResourceLoad {
  /** 日期 */
  date: Date;

  /** 负载小时数 */
  hours: number;

  /** 负载百分比 */
  percentage: number;

  /** 是否超载 */
  isOverloaded: boolean;
}

/**
 * 资源创建数据
 */
export type ResourceCreate = Omit<Resource, 'id'>;

/**
 * 资源更新数据
 */
export type ResourceUpdate = Partial<Omit<Resource, 'id'>>;

