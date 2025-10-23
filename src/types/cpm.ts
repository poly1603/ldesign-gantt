/**
 * CPM (Critical Path Method) 关键路径法相关类型
 */

import type { Task } from './task';
import type { Dependency } from './dependency';

/**
 * CPM 计算结果
 */
export interface CPMResult {
  /** 关键路径任务 ID 列表 */
  criticalPath: string[];

  /** 关键路径任务对象列表 */
  criticalTasks: Task[];

  /** 关键路径依赖列表 */
  criticalDependencies: Dependency[];

  /** 项目总工期（天数） */
  projectDuration: number;

  /** 项目开始日期 */
  projectStart: Date;

  /** 项目结束日期 */
  projectEnd: Date;

  /** 任务浮动时间映射 */
  taskFloats: Map<string, TaskFloat>;
}

/**
 * 任务浮动时间信息
 */
export interface TaskFloat {
  /** 任务 ID */
  taskId: string;

  /** 总浮动时间（天数） */
  totalFloat: number;

  /** 自由浮动时间（天数） */
  freeFloat: number;

  /** 最早开始时间 */
  earlyStart: Date;

  /** 最早结束时间 */
  earlyFinish: Date;

  /** 最晚开始时间 */
  lateStart: Date;

  /** 最晚结束时间 */
  lateFinish: Date;

  /** 是否在关键路径上 */
  isCritical: boolean;
}

/**
 * 任务图节点
 */
export interface TaskNode {
  /** 任务 ID */
  id: string;

  /** 任务对象 */
  task: Task;

  /** 前置任务节点 */
  predecessors: TaskNode[];

  /** 后续任务节点 */
  successors: TaskNode[];

  /** 最早开始时间（数值，方便计算） */
  earlyStart: number;

  /** 最早结束时间 */
  earlyFinish: number;

  /** 最晚开始时间 */
  lateStart: number;

  /** 最晚结束时间 */
  lateFinish: number;

  /** 持续时间 */
  duration: number;
}

/**
 * 任务图（有向无环图）
 */
export interface TaskGraph {
  /** 节点映射 */
  nodes: Map<string, TaskNode>;

  /** 起始节点（无前置任务的节点） */
  startNodes: TaskNode[];

  /** 结束节点（无后续任务的节点） */
  endNodes: TaskNode[];

  /** 依赖关系 */
  dependencies: Dependency[];
}

