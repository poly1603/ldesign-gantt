/**
 * 依赖关系类型定义
 */

/**
 * 依赖类型
 * - FS: Finish-to-Start (完成-开始)
 * - SS: Start-to-Start (开始-开始)
 * - FF: Finish-to-Finish (完成-完成)
 * - SF: Start-to-Finish (开始-完成)
 */
export type DependencyType = 'FS' | 'SS' | 'FF' | 'SF';

export interface Dependency {
  /** 依赖唯一标识 */
  id: string;

  /** 前置任务 ID */
  from: string;

  /** 后续任务 ID */
  to: string;

  /** 依赖类型 */
  type: DependencyType;

  /** 延迟天数（可为负，表示提前） */
  lag?: number;

  /** 是否是关键路径上的依赖 */
  isCritical?: boolean;

  /** 依赖描述 */
  description?: string;
}

/**
 * 依赖创建数据
 */
export type DependencyCreate = Omit<Dependency, 'id' | 'isCritical'>;

/**
 * 依赖更新数据
 */
export type DependencyUpdate = Partial<Omit<Dependency, 'id' | 'from' | 'to'>>;

