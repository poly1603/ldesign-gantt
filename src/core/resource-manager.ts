/**
 * 资源管理器
 */

import type { Resource, ResourceAllocation, ResourceConflict, ResourceLoad } from '../types/resource';
import type { Task } from '../types/task';
import { isDateRangeOverlap, getDatesBetween } from '../utils/date-utils';
import { generateId } from '../utils/helpers';

export class ResourceManager {
  private resources: Map<string, Resource> = new Map();
  private allocations: Map<string, ResourceAllocation[]> = new Map(); // resourceId -> allocations
  private tasks: Task[] = [];

  constructor(resources: Resource[] = [], tasks: Task[] = []) {
    this.initResources(resources);
    this.tasks = tasks;
  }

  /**
   * 初始化资源
   */
  private initResources(resources: Resource[]): void {
    for (const resource of resources) {
      this.resources.set(resource.id, { ...resource });
      this.allocations.set(resource.id, []);
    }
  }

  /**
   * 设置任务列表
   */
  setTasks(tasks: Task[]): void {
    this.tasks = tasks;
    this.rebuildAllocations();
  }

  /**
   * 重建资源分配
   */
  private rebuildAllocations(): void {
    // 清空现有分配
    for (const resourceId of this.allocations.keys()) {
      this.allocations.set(resourceId, []);
    }

    // 根据任务重建
    for (const task of this.tasks) {
      if (task.resources) {
        for (const resourceId of task.resources) {
          this.allocateResource(task.id, resourceId, 100);
        }
      }
    }
  }

  /**
   * 分配资源
   */
  allocateResource(
    taskId: string,
    resourceId: string,
    allocation: number = 100
  ): boolean {
    const resource = this.resources.get(resourceId);
    if (!resource) return false;

    // 检查冲突
    const conflicts = this.checkConflicts(taskId, resourceId);
    if (conflicts.length > 0) {
      console.warn(`资源 ${resource.name} 存在冲突`, conflicts);
      // 仍然允许分配，但会标记冲突
    }

    // 添加分配
    const allocations = this.allocations.get(resourceId) || [];

    // 检查是否已存在
    const existing = allocations.find(a => a.taskId === taskId);
    if (existing) {
      existing.allocation = allocation;
    } else {
      allocations.push({
        resourceId,
        taskId,
        allocation,
        hours: this.calculateHours(taskId, allocation),
      });
    }

    this.allocations.set(resourceId, allocations);
    return true;
  }

  /**
   * 取消资源分配
   */
  deallocateResource(taskId: string, resourceId: string): boolean {
    const allocations = this.allocations.get(resourceId);
    if (!allocations) return false;

    const filtered = allocations.filter(a => a.taskId !== taskId);
    this.allocations.set(resourceId, filtered);

    return filtered.length < allocations.length;
  }

  /**
   * 检查资源冲突
   */
  checkConflicts(taskId: string, resourceId: string): ResourceConflict[] {
    const task = this.getTask(taskId);
    if (!task) return [];

    const allocations = this.allocations.get(resourceId) || [];
    const conflicts: ResourceConflict[] = [];

    // 按日期检查冲突
    const dates = getDatesBetween(task.startDate, task.endDate);

    for (const date of dates) {
      const conflictingTasks: string[] = [];
      let totalLoad = 0;

      for (const alloc of allocations) {
        if (alloc.taskId === taskId) continue;

        const allocTask = this.getTask(alloc.taskId);
        if (!allocTask) continue;

        // 检查时间重叠
        if (isDateRangeOverlap(
          task.startDate,
          task.endDate,
          allocTask.startDate,
          allocTask.endDate
        )) {
          conflictingTasks.push(alloc.taskId);
          totalLoad += alloc.allocation;
        }
      }

      // 如果超过100%，则有冲突
      if (totalLoad > 100) {
        conflicts.push({
          resourceId,
          taskIds: [taskId, ...conflictingTasks],
          date,
          overload: totalLoad - 100,
        });
      }
    }

    return conflicts;
  }

  /**
   * 获取资源负载
   */
  getResourceLoad(
    resourceId: string,
    startDate?: Date,
    endDate?: Date
  ): ResourceLoad[] {
    const resource = this.resources.get(resourceId);
    if (!resource) return [];

    const allocations = this.allocations.get(resourceId) || [];
    const loads: Map<string, ResourceLoad> = new Map();

    // 确定日期范围
    let dateRange: Date[];
    if (startDate && endDate) {
      dateRange = getDatesBetween(startDate, endDate);
    } else {
      // 使用所有分配任务的日期范围
      const allDates: Date[] = [];
      for (const alloc of allocations) {
        const task = this.getTask(alloc.taskId);
        if (task) {
          allDates.push(...getDatesBetween(task.startDate, task.endDate));
        }
      }
      dateRange = Array.from(new Set(allDates.map(d => d.toDateString())))
        .map(ds => new Date(ds))
        .sort((a, b) => a.getTime() - b.getTime());
    }

    // 计算每日负载
    for (const date of dateRange) {
      let totalHours = 0;

      for (const alloc of allocations) {
        const task = this.getTask(alloc.taskId);
        if (!task) continue;

        // 检查任务是否在该日期
        if (date >= task.startDate && date <= task.endDate) {
          const hoursPerDay = (alloc.hours || 0) / task.duration;
          totalHours += hoursPerDay;
        }
      }

      const capacity = resource.capacity || 8; // 默认8小时/天
      const percentage = (totalHours / capacity) * 100;

      loads.set(date.toDateString(), {
        date,
        hours: totalHours,
        percentage,
        isOverloaded: percentage > 100,
      });
    }

    return Array.from(loads.values()).sort((a, b) =>
      a.date.getTime() - b.date.getTime()
    );
  }

  /**
   * 获取资源分配
   */
  getResourceAllocations(resourceId: string): ResourceAllocation[] {
    return this.allocations.get(resourceId) || [];
  }

  /**
   * 获取任务的资源分配
   */
  getTaskAllocations(taskId: string): ResourceAllocation[] {
    const result: ResourceAllocation[] = [];

    for (const [resourceId, allocations] of this.allocations) {
      const alloc = allocations.find(a => a.taskId === taskId);
      if (alloc) {
        result.push(alloc);
      }
    }

    return result;
  }

  /**
   * 计算工时
   */
  private calculateHours(taskId: string, allocation: number): number {
    const task = this.getTask(taskId);
    if (!task) return 0;

    const hoursPerDay = 8; // 默认每天8小时
    return (task.duration * hoursPerDay * allocation) / 100;
  }

  /**
   * 获取任务
   */
  private getTask(taskId: string): Task | undefined {
    return this.tasks.find(t => t.id === taskId);
  }

  /**
   * 添加资源
   */
  addResource(resource: Resource): void {
    this.resources.set(resource.id, resource);
    this.allocations.set(resource.id, []);
  }

  /**
   * 删除资源
   */
  removeResource(resourceId: string): boolean {
    this.resources.delete(resourceId);
    this.allocations.delete(resourceId);
    return true;
  }

  /**
   * 获取所有资源
   */
  getResources(): Resource[] {
    return Array.from(this.resources.values());
  }

  /**
   * 获取资源
   */
  getResource(resourceId: string): Resource | undefined {
    return this.resources.get(resourceId);
  }

  /**
   * 清空
   */
  clear(): void {
    this.resources.clear();
    this.allocations.clear();
  }
}

