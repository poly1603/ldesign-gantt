/**
 * 增强版资源管理器 - 资源冲突检测、负载分析、优化分配
 */

import type { Task } from '../types/task';
import type { Resource } from '../types/resource';
import { getWorkingDaysBetween, isWorkingDay } from '../utils/date-utils';

export interface ResourceAllocation {
  taskId: string;
  resourceId: string;
  load: number; // 负载百分比 (0-100)
  startDate: Date;
  endDate: Date;
  role?: string; // 角色
}

export interface ResourceConflict {
  resourceId: string;
  date: Date;
  conflictingTasks: string[];
  totalLoad: number;
  severity: 'warning' | 'error';
}

export interface ResourceLoadChart {
  resourceId: string;
  dailyLoad: Map<string, number>; // 日期 -> 负载
  peakLoad: number;
  averageLoad: number;
  overloadDays: number;
}

export interface ResourceOptimizationSuggestion {
  type: 'reassign' | 'delay' | 'split' | 'level';
  taskId: string;
  fromResource?: string;
  toResource?: string;
  delayDays?: number;
  reason: string;
  impact: 'low' | 'medium' | 'high';
}

export class ResourceManagerEnhanced {
  private resources: Map<string, Resource> = new Map();
  private allocations: Map<string, ResourceAllocation[]> = new Map(); // taskId -> allocations
  private resourceAllocations: Map<string, ResourceAllocation[]> = new Map(); // resourceId -> allocations
  private workingDays: number[] = [1, 2, 3, 4, 5];
  private holidays: Date[] = [];
  private maxResourceLoad = 100; // 默认最大负载

  constructor(
    resources: Resource[] = [],
    tasks: Task[] = [],
    options: {
      workingDays?: number[];
      holidays?: Date[];
      maxResourceLoad?: number;
    } = {}
  ) {
    // 初始化资源
    for (const resource of resources) {
      this.resources.set(resource.id, resource);
    }

    // 设置选项
    if (options.workingDays) this.workingDays = options.workingDays;
    if (options.holidays) this.holidays = options.holidays;
    if (options.maxResourceLoad) this.maxResourceLoad = options.maxResourceLoad;

    // 初始化分配
    this.initializeAllocations(tasks);
  }

  /**
   * 初始化资源分配
   */
  private initializeAllocations(tasks: Task[]): void {
    for (const task of tasks) {
      if (!task.resources) continue;

      for (const resourceId of task.resources) {
        const allocation: ResourceAllocation = {
          taskId: task.id,
          resourceId,
          load: task.resourceLoad || 100,
          startDate: task.startDate,
          endDate: task.endDate,
        };

        this.addAllocation(allocation);
      }
    }
  }

  /**
   * 添加资源分配
   */
  addAllocation(allocation: ResourceAllocation): void {
    // 添加到任务分配
    if (!this.allocations.has(allocation.taskId)) {
      this.allocations.set(allocation.taskId, []);
    }
    this.allocations.get(allocation.taskId)!.push(allocation);

    // 添加到资源分配
    if (!this.resourceAllocations.has(allocation.resourceId)) {
      this.resourceAllocations.set(allocation.resourceId, []);
    }
    this.resourceAllocations.get(allocation.resourceId)!.push(allocation);
  }

  /**
   * 检测资源冲突
   */
  detectConflicts(startDate?: Date, endDate?: Date): ResourceConflict[] {
    const conflicts: ResourceConflict[] = [];
    const conflictMap = new Map<string, ResourceConflict>();

    for (const [resourceId, allocations] of this.resourceAllocations) {
      const resource = this.resources.get(resourceId);
      const maxLoad = resource?.capacity || this.maxResourceLoad;

      // 按日期分组计算负载
      const dailyLoad = this.calculateDailyLoad(allocations, startDate, endDate);

      for (const [dateStr, dayData] of dailyLoad) {
        if (dayData.load > maxLoad) {
          const key = `${resourceId}-${dateStr}`;

          if (!conflictMap.has(key)) {
            conflictMap.set(key, {
              resourceId,
              date: new Date(dateStr),
              conflictingTasks: dayData.tasks,
              totalLoad: dayData.load,
              severity: dayData.load > maxLoad * 1.5 ? 'error' : 'warning',
            });
          }
        }
      }
    }

    return Array.from(conflictMap.values());
  }

  /**
   * 计算每日负载
   */
  private calculateDailyLoad(
    allocations: ResourceAllocation[],
    startDate?: Date,
    endDate?: Date
  ): Map<string, { load: number; tasks: string[] }> {
    const dailyLoad = new Map<string, { load: number; tasks: string[] }>();

    for (const allocation of allocations) {
      const days = getWorkingDaysBetween(
        allocation.startDate,
        allocation.endDate,
        this.workingDays,
        this.holidays
      );

      for (const day of days) {
        // 检查是否在指定范围内
        if (startDate && day < startDate) continue;
        if (endDate && day > endDate) continue;

        const dateStr = day.toISOString().split('T')[0];
        const existing = dailyLoad.get(dateStr) || { load: 0, tasks: [] };

        existing.load += allocation.load;
        existing.tasks.push(allocation.taskId);

        dailyLoad.set(dateStr, existing);
      }
    }

    return dailyLoad;
  }

  /**
   * 获取资源负载图表数据
   */
  getResourceLoadChart(resourceId: string, period: number = 30): ResourceLoadChart | null {
    const allocations = this.resourceAllocations.get(resourceId);
    if (!allocations || allocations.length === 0) return null;

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + period);

    const dailyLoad = this.calculateDailyLoad(allocations, startDate, endDate);
    const resource = this.resources.get(resourceId);
    const maxLoad = resource?.capacity || this.maxResourceLoad;

    let totalLoad = 0;
    let peakLoad = 0;
    let overloadDays = 0;

    for (const [, dayData] of dailyLoad) {
      totalLoad += dayData.load;
      peakLoad = Math.max(peakLoad, dayData.load);

      if (dayData.load > maxLoad) {
        overloadDays++;
      }
    }

    const averageLoad = dailyLoad.size > 0 ? totalLoad / dailyLoad.size : 0;

    return {
      resourceId,
      dailyLoad,
      peakLoad,
      averageLoad,
      overloadDays,
    };
  }

  /**
   * 获取资源可用性
   */
  getResourceAvailability(
    resourceId: string,
    startDate: Date,
    endDate: Date
  ): { available: boolean; currentLoad: number; availableCapacity: number } {
    const resource = this.resources.get(resourceId);
    if (!resource) {
      return { available: false, currentLoad: 0, availableCapacity: 0 };
    }

    const allocations = this.resourceAllocations.get(resourceId) || [];
    const maxLoad = resource.capacity || this.maxResourceLoad;

    // 检查期间内的最大负载
    let maxCurrentLoad = 0;
    const days = getWorkingDaysBetween(startDate, endDate, this.workingDays, this.holidays);

    for (const day of days) {
      let dayLoad = 0;

      for (const allocation of allocations) {
        if (allocation.startDate <= day && allocation.endDate >= day) {
          dayLoad += allocation.load;
        }
      }

      maxCurrentLoad = Math.max(maxCurrentLoad, dayLoad);
    }

    const availableCapacity = Math.max(0, maxLoad - maxCurrentLoad);

    return {
      available: availableCapacity > 0,
      currentLoad: maxCurrentLoad,
      availableCapacity,
    };
  }

  /**
   * 优化资源分配建议
   */
  generateOptimizationSuggestions(): ResourceOptimizationSuggestion[] {
    const suggestions: ResourceOptimizationSuggestion[] = [];
    const conflicts = this.detectConflicts();

    // 1. 处理资源冲突
    for (const conflict of conflicts) {
      if (conflict.severity === 'error') {
        // 寻找可用资源进行重新分配
        const alternativeResource = this.findAlternativeResource(
          conflict.resourceId,
          conflict.date
        );

        if (alternativeResource) {
          suggestions.push({
            type: 'reassign',
            taskId: conflict.conflictingTasks[0], // 选择一个任务重新分配
            fromResource: conflict.resourceId,
            toResource: alternativeResource.id,
            reason: `资源 ${conflict.resourceId} 在 ${conflict.date.toLocaleDateString()} 超载 ${conflict.totalLoad}%`,
            impact: 'high',
          });
        } else {
          // 建议延迟任务
          suggestions.push({
            type: 'delay',
            taskId: conflict.conflictingTasks[conflict.conflictingTasks.length - 1],
            delayDays: 1,
            reason: `资源冲突：${conflict.resourceId} 超载`,
            impact: 'medium',
          });
        }
      }
    }

    // 2. 资源平衡建议
    const resourceLoads = new Map<string, number>();

    for (const [resourceId, allocations] of this.resourceAllocations) {
      const chart = this.getResourceLoadChart(resourceId);
      if (chart) {
        resourceLoads.set(resourceId, chart.averageLoad);
      }
    }

    // 找出负载不均衡的资源
    const avgLoad = Array.from(resourceLoads.values()).reduce((a, b) => a + b, 0) / resourceLoads.size;

    for (const [resourceId, load] of resourceLoads) {
      if (load > avgLoad * 1.5) {
        // 高负载资源
        const underloadedResource = this.findUnderloadedResource(avgLoad);

        if (underloadedResource) {
          suggestions.push({
            type: 'level',
            taskId: '', // 需要具体分析哪个任务
            fromResource: resourceId,
            toResource: underloadedResource,
            reason: `资源负载不均：${resourceId} 平均负载 ${load.toFixed(0)}%`,
            impact: 'low',
          });
        }
      }
    }

    return suggestions;
  }

  /**
   * 查找替代资源
   */
  private findAlternativeResource(
    originalResourceId: string,
    date: Date
  ): Resource | null {
    const originalResource = this.resources.get(originalResourceId);
    if (!originalResource) return null;

    // 查找相同类型/技能的资源
    for (const [resourceId, resource] of this.resources) {
      if (resourceId === originalResourceId) continue;

      // 检查技能匹配
      if (resource.type === originalResource.type ||
        (resource.skills && originalResource.skills &&
          resource.skills.some(s => originalResource.skills!.includes(s)))) {

        // 检查可用性
        const availability = this.getResourceAvailability(
          resourceId,
          date,
          date
        );

        if (availability.available && availability.availableCapacity >= 50) {
          return resource;
        }
      }
    }

    return null;
  }

  /**
   * 查找低负载资源
   */
  private findUnderloadedResource(threshold: number): string | null {
    for (const [resourceId, allocations] of this.resourceAllocations) {
      const chart = this.getResourceLoadChart(resourceId);

      if (chart && chart.averageLoad < threshold * 0.7) {
        return resourceId;
      }
    }

    return null;
  }

  /**
   * 应用优化建议
   */
  applyOptimizationSuggestion(
    suggestion: ResourceOptimizationSuggestion,
    tasks: Task[]
  ): boolean {
    switch (suggestion.type) {
      case 'reassign':
        return this.reassignResource(
          suggestion.taskId,
          suggestion.fromResource!,
          suggestion.toResource!,
          tasks
        );

      case 'delay':
        return this.delayTask(
          suggestion.taskId,
          suggestion.delayDays!,
          tasks
        );

      default:
        return false;
    }
  }

  /**
   * 重新分配资源
   */
  private reassignResource(
    taskId: string,
    fromResourceId: string,
    toResourceId: string,
    tasks: Task[]
  ): boolean {
    const task = tasks.find(t => t.id === taskId);
    if (!task || !task.resources) return false;

    const index = task.resources.indexOf(fromResourceId);
    if (index === -1) return false;

    // 更新任务资源
    task.resources[index] = toResourceId;

    // 更新分配记录
    const allocations = this.allocations.get(taskId);
    if (allocations) {
      const allocation = allocations.find(a => a.resourceId === fromResourceId);
      if (allocation) {
        allocation.resourceId = toResourceId;
      }
    }

    return true;
  }

  /**
   * 延迟任务
   */
  private delayTask(taskId: string, days: number, tasks: Task[]): boolean {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return false;

    // 延迟任务
    task.startDate = new Date(task.startDate);
    task.startDate.setDate(task.startDate.getDate() + days);

    task.endDate = new Date(task.endDate);
    task.endDate.setDate(task.endDate.getDate() + days);

    // 更新分配记录
    const allocations = this.allocations.get(taskId);
    if (allocations) {
      for (const allocation of allocations) {
        allocation.startDate = task.startDate;
        allocation.endDate = task.endDate;
      }
    }

    return true;
  }

  /**
   * 获取资源利用率报告
   */
  getUtilizationReport(): {
    overall: number;
    byResource: Map<string, number>;
    underutilized: string[];
    overutilized: string[];
  } {
    const byResource = new Map<string, number>();
    const underutilized: string[] = [];
    const overutilized: string[] = [];
    let totalUtilization = 0;

    for (const [resourceId] of this.resources) {
      const chart = this.getResourceLoadChart(resourceId);

      if (chart) {
        const utilization = chart.averageLoad;
        byResource.set(resourceId, utilization);
        totalUtilization += utilization;

        if (utilization < 50) {
          underutilized.push(resourceId);
        } else if (utilization > 90) {
          overutilized.push(resourceId);
        }
      }
    }

    return {
      overall: this.resources.size > 0 ? totalUtilization / this.resources.size : 0,
      byResource,
      underutilized,
      overutilized,
    };
  }

  /**
   * 清空数据
   */
  clear(): void {
    this.resources.clear();
    this.allocations.clear();
    this.resourceAllocations.clear();
  }
}



