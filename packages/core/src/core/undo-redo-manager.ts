/**
 * 撤销重做管理器 - 支持操作历史记录和恢复
 */

import type { Task } from '../types/task';
import type { Dependency } from '../types/dependency';
import { deepClone } from '../utils/helpers';

export type ActionType =
  | 'task-create'
  | 'task-update'
  | 'task-delete'
  | 'task-move'
  | 'task-resize'
  | 'dependency-create'
  | 'dependency-delete'
  | 'batch-update';

export interface Action {
  id: string;
  type: ActionType;
  timestamp: Date;
  description: string;
  data: {
    before: any;
    after: any;
    targetId?: string;
    targetIds?: string[];
  };
}

export interface UndoRedoOptions {
  maxHistorySize?: number;
  batchDelay?: number; // 批量操作的延迟时间
  onUndo?: (action: Action) => void;
  onRedo?: (action: Action) => void;
  onChange?: (canUndo: boolean, canRedo: boolean) => void;
}

export class UndoRedoManager {
  private history: Action[] = [];
  private currentIndex = -1;
  private maxHistorySize: number;
  private batchDelay: number;
  private batchTimer?: NodeJS.Timeout;
  private pendingBatch: Action[] = [];
  private options: UndoRedoOptions;

  constructor(options: UndoRedoOptions = {}) {
    this.maxHistorySize = options.maxHistorySize || 50;
    this.batchDelay = options.batchDelay || 300;
    this.options = options;
  }

  /**
   * 记录操作
   */
  record(action: Omit<Action, 'id' | 'timestamp'>): void {
    const fullAction: Action = {
      ...action,
      id: this.generateActionId(),
      timestamp: new Date(),
    };

    // 如果不在最后，删除后面的历史
    if (this.currentIndex < this.history.length - 1) {
      this.history.splice(this.currentIndex + 1);
    }

    // 添加新操作
    this.history.push(fullAction);
    this.currentIndex++;

    // 限制历史大小
    if (this.history.length > this.maxHistorySize) {
      const removeCount = this.history.length - this.maxHistorySize;
      this.history.splice(0, removeCount);
      this.currentIndex -= removeCount;
    }

    // 触发变更回调
    this.notifyChange();
  }

  /**
   * 批量记录操作
   */
  recordBatch(actions: Omit<Action, 'id' | 'timestamp'>[]): void {
    // 清除之前的批量定时器
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
    }

    // 添加到待处理批量操作
    this.pendingBatch.push(...actions.map(a => ({
      ...a,
      id: this.generateActionId(),
      timestamp: new Date(),
    })));

    // 设置定时器，延迟执行批量操作
    this.batchTimer = setTimeout(() => {
      if (this.pendingBatch.length > 0) {
        const batchAction: Action = {
          id: this.generateActionId(),
          type: 'batch-update',
          timestamp: new Date(),
          description: `批量操作 (${this.pendingBatch.length} 项)`,
          data: {
            before: this.pendingBatch.map(a => a.data.before),
            after: this.pendingBatch.map(a => a.data.after),
            targetIds: this.pendingBatch.map(a => a.data.targetId).filter(Boolean) as string[],
          },
        };

        this.record(batchAction);
        this.pendingBatch = [];
      }
    }, this.batchDelay);
  }

  /**
   * 撤销
   */
  undo(): Action | null {
    if (!this.canUndo()) return null;

    const action = this.history[this.currentIndex];
    this.currentIndex--;

    // 触发撤销回调
    if (this.options.onUndo) {
      this.options.onUndo(action);
    }

    this.notifyChange();
    return action;
  }

  /**
   * 重做
   */
  redo(): Action | null {
    if (!this.canRedo()) return null;

    this.currentIndex++;
    const action = this.history[this.currentIndex];

    // 触发重做回调
    if (this.options.onRedo) {
      this.options.onRedo(action);
    }

    this.notifyChange();
    return action;
  }

  /**
   * 是否可以撤销
   */
  canUndo(): boolean {
    return this.currentIndex >= 0;
  }

  /**
   * 是否可以重做
   */
  canRedo(): boolean {
    return this.currentIndex < this.history.length - 1;
  }

  /**
   * 获取撤销列表
   */
  getUndoList(): Action[] {
    return this.history.slice(0, this.currentIndex + 1).reverse();
  }

  /**
   * 获取重做列表
   */
  getRedoList(): Action[] {
    return this.history.slice(this.currentIndex + 1);
  }

  /**
   * 清空历史
   */
  clear(): void {
    this.history = [];
    this.currentIndex = -1;
    this.pendingBatch = [];

    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = undefined;
    }

    this.notifyChange();
  }

  /**
   * 创建任务操作的快照
   */
  createTaskSnapshot(task: Task): any {
    return deepClone({
      id: task.id,
      name: task.name,
      startDate: task.startDate,
      endDate: task.endDate,
      duration: task.duration,
      progress: task.progress,
      parent: task.parent,
      priority: task.priority,
      status: task.status,
      resources: task.resources,
      dependencies: task.dependencies,
      // 其他需要保存的属性
    });
  }

  /**
   * 创建依赖操作的快照
   */
  createDependencySnapshot(dependency: Dependency): any {
    return deepClone({
      id: dependency.id,
      from: dependency.from,
      to: dependency.to,
      type: dependency.type,
      lag: dependency.lag,
    });
  }

  /**
   * 应用撤销操作
   */
  applyUndo(action: Action, tasks: Task[], dependencies: Dependency[]): void {
    switch (action.type) {
      case 'task-create':
        // 删除创建的任务
        this.removeTask(action.data.targetId!, tasks);
        break;

      case 'task-update':
      case 'task-move':
      case 'task-resize':
        // 恢复原始状态
        this.restoreTask(action.data.targetId!, action.data.before, tasks);
        break;

      case 'task-delete':
        // 恢复删除的任务
        this.addTask(action.data.before, tasks);
        break;

      case 'dependency-create':
        // 删除创建的依赖
        this.removeDependency(action.data.targetId!, dependencies);
        break;

      case 'dependency-delete':
        // 恢复删除的依赖
        this.addDependency(action.data.before, dependencies);
        break;

      case 'batch-update':
        // 批量恢复
        const targetIds = action.data.targetIds || [];
        const beforeStates = action.data.before;

        for (let i = 0; i < targetIds.length; i++) {
          this.restoreTask(targetIds[i], beforeStates[i], tasks);
        }
        break;
    }
  }

  /**
   * 应用重做操作
   */
  applyRedo(action: Action, tasks: Task[], dependencies: Dependency[]): void {
    switch (action.type) {
      case 'task-create':
        // 重新创建任务
        this.addTask(action.data.after, tasks);
        break;

      case 'task-update':
      case 'task-move':
      case 'task-resize':
        // 应用更新
        this.restoreTask(action.data.targetId!, action.data.after, tasks);
        break;

      case 'task-delete':
        // 重新删除任务
        this.removeTask(action.data.targetId!, tasks);
        break;

      case 'dependency-create':
        // 重新创建依赖
        this.addDependency(action.data.after, dependencies);
        break;

      case 'dependency-delete':
        // 重新删除依赖
        this.removeDependency(action.data.targetId!, dependencies);
        break;

      case 'batch-update':
        // 批量应用
        const targetIds = action.data.targetIds || [];
        const afterStates = action.data.after;

        for (let i = 0; i < targetIds.length; i++) {
          this.restoreTask(targetIds[i], afterStates[i], tasks);
        }
        break;
    }
  }

  /**
   * 辅助方法：添加任务
   */
  private addTask(taskData: any, tasks: Task[]): void {
    const task: Task = {
      ...taskData,
      startDate: new Date(taskData.startDate),
      endDate: new Date(taskData.endDate),
    };
    tasks.push(task);
  }

  /**
   * 辅助方法：删除任务
   */
  private removeTask(taskId: string, tasks: Task[]): void {
    const index = tasks.findIndex(t => t.id === taskId);
    if (index !== -1) {
      tasks.splice(index, 1);
    }
  }

  /**
   * 辅助方法：恢复任务状态
   */
  private restoreTask(taskId: string, state: any, tasks: Task[]): void {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      Object.assign(task, {
        ...state,
        startDate: new Date(state.startDate),
        endDate: new Date(state.endDate),
      });
    }
  }

  /**
   * 辅助方法：添加依赖
   */
  private addDependency(depData: any, dependencies: Dependency[]): void {
    dependencies.push(depData);
  }

  /**
   * 辅助方法：删除依赖
   */
  private removeDependency(depId: string, dependencies: Dependency[]): void {
    const index = dependencies.findIndex(d => d.id === depId);
    if (index !== -1) {
      dependencies.splice(index, 1);
    }
  }

  /**
   * 生成操作 ID
   */
  private generateActionId(): string {
    return `action-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 通知状态变更
   */
  private notifyChange(): void {
    if (this.options.onChange) {
      this.options.onChange(this.canUndo(), this.canRedo());
    }
  }

  /**
   * 获取历史统计
   */
  getStats(): {
    totalActions: number;
    currentPosition: number;
    canUndo: boolean;
    canRedo: boolean;
    actionTypes: Record<ActionType, number>;
  } {
    const actionTypes: Record<ActionType, number> = {
      'task-create': 0,
      'task-update': 0,
      'task-delete': 0,
      'task-move': 0,
      'task-resize': 0,
      'dependency-create': 0,
      'dependency-delete': 0,
      'batch-update': 0,
    };

    for (const action of this.history) {
      actionTypes[action.type]++;
    }

    return {
      totalActions: this.history.length,
      currentPosition: this.currentIndex + 1,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      actionTypes,
    };
  }
}



