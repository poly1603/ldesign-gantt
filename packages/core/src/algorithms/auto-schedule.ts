/**
 * 自动调度算法 - 智能安排任务时间
 */

import type { Task } from '../types/task';
import type { Dependency } from '../types/dependency';
import type { Resource } from '../types/resource';
import { addWorkingDays, getWorkingDaysBetween } from '../utils/date-utils';

export interface ScheduleOptions {
  startDate?: Date;
  workingDays?: number[];
  holidays?: Date[];
  workHoursPerDay?: number;
  maxResourceLoad?: number; // 资源最大负载（百分比）
  priorityWeight?: number; // 优先级权重
  considerDependencies?: boolean;
  considerResources?: boolean;
  levelResources?: boolean; // 是否进行资源平衡
}

export interface ScheduleResult {
  tasks: Task[];
  conflicts: ConflictInfo[];
  projectEnd: Date;
  warnings: string[];
}

interface ConflictInfo {
  type: 'dependency' | 'resource' | 'constraint';
  taskId: string;
  message: string;
  severity: 'error' | 'warning';
}

export class AutoScheduler {
  private tasks: Map<string, Task> = new Map();
  private dependencies: Dependency[] = [];
  private resources: Map<string, Resource> = new Map();
  private options: Required<ScheduleOptions>;

  constructor(
    tasks: Task[],
    dependencies: Dependency[] = [],
    resources: Resource[] = [],
    options: ScheduleOptions = {}
  ) {
    // 初始化任务映射
    for (const task of tasks) {
      this.tasks.set(task.id, { ...task });
    }

    this.dependencies = dependencies;

    // 初始化资源映射
    for (const resource of resources) {
      this.resources.set(resource.id, resource);
    }

    // 设置默认选项
    this.options = {
      startDate: options.startDate || new Date(),
      workingDays: options.workingDays || [1, 2, 3, 4, 5],
      holidays: options.holidays || [],
      workHoursPerDay: options.workHoursPerDay || 8,
      maxResourceLoad: options.maxResourceLoad || 100,
      priorityWeight: options.priorityWeight || 1.5,
      considerDependencies: options.considerDependencies !== false,
      considerResources: options.considerResources !== false,
      levelResources: options.levelResources || false,
    };
  }

  /**
   * 执行自动调度
   */
  schedule(): ScheduleResult {
    const conflicts: ConflictInfo[] = [];
    const warnings: string[] = [];

    // 1. 拓扑排序 - 确定任务执行顺序
    const sortedTasks = this.topologicalSort();

    if (!sortedTasks) {
      conflicts.push({
        type: 'dependency',
        taskId: '',
        message: '检测到循环依赖，无法进行自动调度',
        severity: 'error',
      });

      return {
        tasks: Array.from(this.tasks.values()),
        conflicts,
        projectEnd: new Date(),
        warnings,
      };
    }

    // 2. ASAP (As Soon As Possible) 调度
    this.scheduleASAP(sortedTasks);

    // 3. 资源平衡（可选）
    if (this.options.levelResources && this.options.considerResources) {
      const resourceConflicts = this.levelResourceLoads();
      conflicts.push(...resourceConflicts);
    }

    // 4. 检查资源冲突
    if (this.options.considerResources) {
      const resourceConflicts = this.checkResourceConflicts();
      conflicts.push(...resourceConflicts);
    }

    // 5. 优化调度（考虑优先级）
    this.optimizeByPriority();

    // 6. 计算项目结束时间
    let projectEnd = new Date();
    for (const task of this.tasks.values()) {
      if (task.endDate > projectEnd) {
        projectEnd = task.endDate;
      }
    }

    return {
      tasks: Array.from(this.tasks.values()),
      conflicts,
      projectEnd,
      warnings,
    };
  }

  /**
   * 拓扑排序
   */
  private topologicalSort(): Task[] | null {
    const visited = new Set<string>();
    const stack: Task[] = [];
    const recStack = new Set<string>();

    const visit = (taskId: string): boolean => {
      visited.add(taskId);
      recStack.add(taskId);

      const task = this.tasks.get(taskId);
      if (!task) return true;

      // 获取后续任务
      const successors = this.getSuccessors(taskId);
      for (const successor of successors) {
        if (!visited.has(successor.id)) {
          if (!visit(successor.id)) return false;
        } else if (recStack.has(successor.id)) {
          return false; // 循环依赖
        }
      }

      recStack.delete(taskId);
      stack.unshift(task);
      return true;
    };

    for (const taskId of this.tasks.keys()) {
      if (!visited.has(taskId)) {
        if (!visit(taskId)) return null;
      }
    }

    return stack;
  }

  /**
   * ASAP 调度
   */
  private scheduleASAP(sortedTasks: Task[]): void {
    for (const task of sortedTasks) {
      const predecessors = this.getPredecessors(task.id);

      if (predecessors.length === 0) {
        // 没有前置任务，从项目开始日期开始
        task.startDate = this.options.startDate;
      } else {
        // 根据前置任务计算最早开始时间
        let earliestStart = new Date(0);

        for (const pred of predecessors) {
          const dep = this.getDependency(pred.id, task.id);
          if (!dep) continue;

          let constraintDate: Date;
          const lag = dep.lag || 0;

          switch (dep.type) {
            case 'FS': // Finish-to-Start
              constraintDate = addWorkingDays(
                pred.endDate,
                lag,
                this.options.workingDays,
                this.options.holidays
              );
              break;
            case 'SS': // Start-to-Start
              constraintDate = addWorkingDays(
                pred.startDate,
                lag,
                this.options.workingDays,
                this.options.holidays
              );
              break;
            case 'FF': // Finish-to-Finish
              constraintDate = addWorkingDays(
                pred.endDate,
                lag - task.duration,
                this.options.workingDays,
                this.options.holidays
              );
              break;
            case 'SF': // Start-to-Finish
              constraintDate = addWorkingDays(
                pred.startDate,
                lag - task.duration,
                this.options.workingDays,
                this.options.holidays
              );
              break;
            default:
              constraintDate = pred.endDate;
          }

          if (constraintDate > earliestStart) {
            earliestStart = constraintDate;
          }
        }

        task.startDate = earliestStart;
      }

      // 计算结束日期
      task.endDate = addWorkingDays(
        task.startDate,
        task.duration,
        this.options.workingDays,
        this.options.holidays
      );

      // 更新映射中的任务
      this.tasks.set(task.id, task);
    }
  }

  /**
   * 资源平衡
   */
  private levelResourceLoads(): ConflictInfo[] {
    const conflicts: ConflictInfo[] = [];
    const resourceLoad: Map<string, Map<string, number>> = new Map();

    // 计算每天的资源负载
    for (const task of this.tasks.values()) {
      if (!task.resources) continue;

      for (const resourceId of task.resources) {
        if (!resourceLoad.has(resourceId)) {
          resourceLoad.set(resourceId, new Map());
        }

        const dailyLoad = resourceLoad.get(resourceId)!;
        const days = getWorkingDaysBetween(
          task.startDate,
          task.endDate,
          this.options.workingDays,
          this.options.holidays
        );

        for (const day of days) {
          const dayKey = day.toISOString().split('T')[0];
          const currentLoad = dailyLoad.get(dayKey) || 0;
          dailyLoad.set(dayKey, currentLoad + (task.resourceLoad || 100));
        }
      }
    }

    // 平衡超载的资源
    for (const [resourceId, dailyLoad] of resourceLoad) {
      const resource = this.resources.get(resourceId);
      if (!resource) continue;

      const maxLoad = resource.capacity || this.options.maxResourceLoad;

      for (const [day, load] of dailyLoad) {
        if (load > maxLoad) {
          // 找出该天的所有任务
          const tasksOnDay: Task[] = [];
          for (const task of this.tasks.values()) {
            if (!task.resources?.includes(resourceId)) continue;

            const taskDay = new Date(day);
            if (task.startDate <= taskDay && task.endDate >= taskDay) {
              tasksOnDay.push(task);
            }
          }

          // 按优先级排序
          tasksOnDay.sort((a, b) => {
            const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
            const aPriority = priorityOrder[a.priority || 'medium'];
            const bPriority = priorityOrder[b.priority || 'medium'];
            return aPriority - bPriority;
          });

          // 延迟低优先级任务
          let currentDayLoad = 0;
          for (const task of tasksOnDay) {
            currentDayLoad += task.resourceLoad || 100;

            if (currentDayLoad > maxLoad) {
              // 延迟任务
              const delay = 1; // 延迟一个工作日
              task.startDate = addWorkingDays(
                task.startDate,
                delay,
                this.options.workingDays,
                this.options.holidays
              );
              task.endDate = addWorkingDays(
                task.endDate,
                delay,
                this.options.workingDays,
                this.options.holidays
              );

              this.tasks.set(task.id, task);

              conflicts.push({
                type: 'resource',
                taskId: task.id,
                message: `任务因资源 ${resource.name} 超载而延迟`,
                severity: 'warning',
              });
            }
          }
        }
      }
    }

    return conflicts;
  }

  /**
   * 检查资源冲突
   */
  private checkResourceConflicts(): ConflictInfo[] {
    const conflicts: ConflictInfo[] = [];

    for (const task of this.tasks.values()) {
      if (!task.resources || task.resources.length === 0) continue;

      for (const resourceId of task.resources) {
        const resource = this.resources.get(resourceId);

        if (!resource) {
          conflicts.push({
            type: 'resource',
            taskId: task.id,
            message: `资源 ${resourceId} 不存在`,
            severity: 'error',
          });
          continue;
        }

        // 检查资源可用性
        if (resource.availability) {
          const isAvailable = resource.availability.some(period => {
            return task.startDate >= period.start && task.endDate <= period.end;
          });

          if (!isAvailable) {
            conflicts.push({
              type: 'resource',
              taskId: task.id,
              message: `资源 ${resource.name} 在任务期间不可用`,
              severity: 'warning',
            });
          }
        }
      }
    }

    return conflicts;
  }

  /**
   * 根据优先级优化调度
   */
  private optimizeByPriority(): void {
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };

    // 按优先级分组
    const tasksByPriority = new Map<string, Task[]>();

    for (const task of this.tasks.values()) {
      const priority = task.priority || 'medium';
      if (!tasksByPriority.has(priority)) {
        tasksByPriority.set(priority, []);
      }
      tasksByPriority.get(priority)!.push(task);
    }

    // 确保高优先级任务尽早开始
    for (const [priority, tasks] of tasksByPriority) {
      if (priority === 'critical' || priority === 'high') {
        for (const task of tasks) {
          // 检查是否可以提前
          const predecessors = this.getPredecessors(task.id);
          if (predecessors.length === 0) {
            // 可以立即开始
            if (task.startDate > this.options.startDate) {
              task.startDate = this.options.startDate;
              task.endDate = addWorkingDays(
                task.startDate,
                task.duration,
                this.options.workingDays,
                this.options.holidays
              );
              this.tasks.set(task.id, task);
            }
          }
        }
      }
    }
  }

  /**
   * 获取前置任务
   */
  private getPredecessors(taskId: string): Task[] {
    const predecessors: Task[] = [];

    for (const dep of this.dependencies) {
      if (dep.to === taskId) {
        const pred = this.tasks.get(dep.from);
        if (pred) {
          predecessors.push(pred);
        }
      }
    }

    return predecessors;
  }

  /**
   * 获取后续任务
   */
  private getSuccessors(taskId: string): Task[] {
    const successors: Task[] = [];

    for (const dep of this.dependencies) {
      if (dep.from === taskId) {
        const succ = this.tasks.get(dep.to);
        if (succ) {
          successors.push(succ);
        }
      }
    }

    return successors;
  }

  /**
   * 获取依赖关系
   */
  private getDependency(fromId: string, toId: string): Dependency | undefined {
    return this.dependencies.find(
      dep => dep.from === fromId && dep.to === toId
    );
  }
}




