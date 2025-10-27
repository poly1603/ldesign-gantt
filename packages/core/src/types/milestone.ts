/**
 * 里程碑类型定义
 */

export interface Milestone {
  /** 里程碑唯一标识 */
  id: string;

  /** 里程碑名称 */
  name: string;

  /** 里程碑日期 */
  date: Date;

  /** 是否是关键里程碑 */
  critical?: boolean;

  /** 里程碑描述 */
  description?: string;

  /** 里程碑颜色 */
  color?: string;

  /** 关联任务 ID */
  taskId?: string;

  /** 扩展元数据 */
  metadata?: Record<string, any>;
}

/**
 * 里程碑创建数据
 */
export type MilestoneCreate = Omit<Milestone, 'id'>;

/**
 * 里程碑更新数据
 */
export type MilestoneUpdate = Partial<Omit<Milestone, 'id'>>;

