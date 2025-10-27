/**
 * CPM (Critical Path Method) 关键路径法算法实现
 */

import type { Task } from '../types/task';
import type { Dependency, DependencyType } from '../types/dependency';
import type { CPMResult, TaskNode, TaskGraph, TaskFloat } from '../types/cpm';
import { getDaysDifference, addWorkingDays } from '../utils/date-utils';

export class CPMCalculator {
  private tasks: Task[] = [];
  private dependencies: Dependency[] = [];
  private workingDays: number[] = [1, 2, 3, 4, 5];
  private holidays: Date[] = [];

  constructor(
    tasks: Task[],
    dependencies: Dependency[] = [],
    workingDays?: number[],
    holidays?: Date[]
  ) {
    this.tasks = tasks;
    this.dependencies = dependencies;
    if (workingDays) this.workingDays = workingDays;
    if (holidays) this.holidays = holidays;
  }

  /**
   * 计算关键路径
   */
  calculate(): CPMResult {
    // 1. 构建任务图
    const graph = this.buildGraph();

    // 2. 检测循环依赖
    if (this.detectCycle(graph)) {
      throw new Error('检测到循环依赖，无法计算关键路径');
    }

    // 3. 正向计算（最早时间）
    this.forwardPass(graph);

    // 4. 反向计算（最晚时间）
    this.backwardPass(graph);

    // 5. 计算浮动时间
    const taskFloats = this.calculateFloat(graph);

    // 6. 识别关键路径
    const criticalTaskIds: string[] = [];
    const criticalTasks: Task[] = [];

    taskFloats.forEach((float, taskId) => {
      if (float.isCritical) {
        criticalTaskIds.push(taskId);
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
          criticalTasks.push({
            ...task,
            isCritical: true,
            earlyStart: float.earlyStart,
            earlyFinish: float.earlyFinish,
            lateStart: float.lateStart,
            lateFinish: float.lateFinish,
            float: float.totalFloat,
          });
        }
      }
    });

    // 7. 识别关键依赖
    const criticalDependencies = this.getCriticalDependencies(criticalTaskIds);

    // 8. 计算项目时间
    const projectStart = this.getProjectStart(graph);
    const projectEnd = this.getProjectEnd(graph);
    const projectDuration = getDaysDifference(projectStart, projectEnd);

    return {
      criticalPath: criticalTaskIds,
      criticalTasks,
      criticalDependencies,
      projectDuration,
      projectStart,
      projectEnd,
      taskFloats,
    };
  }

  /**
   * 构建任务图（有向无环图）
   */
  private buildGraph(): TaskGraph {
    const nodes = new Map<string, TaskNode>();

    // 创建节点
    for (const task of this.tasks) {
      nodes.set(task.id, {
        id: task.id,
        task,
        predecessors: [],
        successors: [],
        earlyStart: 0,
        earlyFinish: 0,
        lateStart: 0,
        lateFinish: 0,
        duration: task.duration,
      });
    }

    // 建立前后关系
    for (const dep of this.dependencies) {
      const fromNode = nodes.get(dep.from);
      const toNode = nodes.get(dep.to);

      if (fromNode && toNode) {
        if (!fromNode.successors.includes(toNode)) {
          fromNode.successors.push(toNode);
        }
        if (!toNode.predecessors.includes(fromNode)) {
          toNode.predecessors.push(fromNode);
        }
      }
    }

    // 找出起始和结束节点
    const startNodes: TaskNode[] = [];
    const endNodes: TaskNode[] = [];

    for (const node of nodes.values()) {
      if (node.predecessors.length === 0) {
        startNodes.push(node);
      }
      if (node.successors.length === 0) {
        endNodes.push(node);
      }
    }

    return {
      nodes,
      startNodes,
      endNodes,
      dependencies: this.dependencies,
    };
  }

  /**
   * 检测循环依赖（使用拓扑排序）
   */
  private detectCycle(graph: TaskGraph): boolean {
    const visited = new Set<string>();
    const recStack = new Set<string>();

    const dfs = (nodeId: string): boolean => {
      visited.add(nodeId);
      recStack.add(nodeId);

      const node = graph.nodes.get(nodeId);
      if (!node) return false;

      for (const successor of node.successors) {
        if (!visited.has(successor.id)) {
          if (dfs(successor.id)) return true;
        } else if (recStack.has(successor.id)) {
          return true; // 检测到循环
        }
      }

      recStack.delete(nodeId);
      return false;
    };

    for (const nodeId of graph.nodes.keys()) {
      if (!visited.has(nodeId)) {
        if (dfs(nodeId)) return true;
      }
    }

    return false;
  }

  /**
   * 正向计算（最早开始/完成时间）
   */
  private forwardPass(graph: TaskGraph): void {
    const processed = new Set<string>();
    const queue: TaskNode[] = [...graph.startNodes];

    // 初始化起始节点
    for (const node of graph.startNodes) {
      node.earlyStart = 0;
      node.earlyFinish = node.duration;
    }

    while (queue.length > 0) {
      const node = queue.shift()!;

      if (processed.has(node.id)) continue;

      // 检查所有前置任务是否已处理
      const allPredecessorsProcessed = node.predecessors.every(pred =>
        processed.has(pred.id)
      );

      if (!allPredecessorsProcessed) {
        queue.push(node); // 稍后重试
        continue;
      }

      // 计算最早开始时间
      if (node.predecessors.length > 0) {
        node.earlyStart = Math.max(
          ...node.predecessors.map(pred => {
            const dep = this.getDependency(pred.id, node.id);
            return this.calculateEarlyStart(pred, node, dep);
          })
        );
      }

      node.earlyFinish = node.earlyStart + node.duration;
      processed.add(node.id);

      // 将后续任务加入队列
      for (const successor of node.successors) {
        if (!processed.has(successor.id)) {
          queue.push(successor);
        }
      }
    }
  }

  /**
   * 计算最早开始时间（考虑依赖类型）
   */
  private calculateEarlyStart(
    predNode: TaskNode,
    succNode: TaskNode,
    dep?: Dependency
  ): number {
    if (!dep) return predNode.earlyFinish;

    const lag = dep.lag || 0;

    switch (dep.type) {
      case 'FS': // Finish-to-Start
        return predNode.earlyFinish + lag;
      case 'SS': // Start-to-Start
        return predNode.earlyStart + lag;
      case 'FF': // Finish-to-Finish
        return predNode.earlyFinish + lag - succNode.duration;
      case 'SF': // Start-to-Finish
        return predNode.earlyStart + lag - succNode.duration;
      default:
        return predNode.earlyFinish;
    }
  }

  /**
   * 反向计算（最晚开始/完成时间）
   */
  private backwardPass(graph: TaskGraph): void {
    const processed = new Set<string>();
    const queue: TaskNode[] = [...graph.endNodes];

    // 初始化结束节点
    const maxEarlyFinish = Math.max(...graph.endNodes.map(n => n.earlyFinish));
    for (const node of graph.endNodes) {
      node.lateFinish = maxEarlyFinish;
      node.lateStart = node.lateFinish - node.duration;
    }

    while (queue.length > 0) {
      const node = queue.shift()!;

      if (processed.has(node.id)) continue;

      // 检查所有后续任务是否已处理
      const allSuccessorsProcessed = node.successors.every(succ =>
        processed.has(succ.id)
      );

      if (!allSuccessorsProcessed) {
        queue.push(node); // 稍后重试
        continue;
      }

      // 计算最晚完成时间
      if (node.successors.length > 0) {
        node.lateFinish = Math.min(
          ...node.successors.map(succ => {
            const dep = this.getDependency(node.id, succ.id);
            return this.calculateLateFinish(node, succ, dep);
          })
        );
      }

      node.lateStart = node.lateFinish - node.duration;
      processed.add(node.id);

      // 将前置任务加入队列
      for (const predecessor of node.predecessors) {
        if (!processed.has(predecessor.id)) {
          queue.push(predecessor);
        }
      }
    }
  }

  /**
   * 计算最晚完成时间（考虑依赖类型）
   */
  private calculateLateFinish(
    predNode: TaskNode,
    succNode: TaskNode,
    dep?: Dependency
  ): number {
    if (!dep) return succNode.lateStart;

    const lag = dep.lag || 0;

    switch (dep.type) {
      case 'FS': // Finish-to-Start
        return succNode.lateStart - lag;
      case 'SS': // Start-to-Start
        return succNode.lateStart - lag + predNode.duration;
      case 'FF': // Finish-to-Finish
        return succNode.lateFinish - lag;
      case 'SF': // Start-to-Finish
        return succNode.lateFinish - lag + predNode.duration;
      default:
        return succNode.lateStart;
    }
  }

  /**
   * 计算浮动时间
   */
  private calculateFloat(graph: TaskGraph): Map<string, TaskFloat> {
    const taskFloats = new Map<string, TaskFloat>();

    for (const [taskId, node] of graph.nodes) {
      const totalFloat = node.lateStart - node.earlyStart;

      // 自由浮动时间：不影响后续任务最早开始时间的延迟
      let freeFloat = totalFloat;
      if (node.successors.length > 0) {
        freeFloat = Math.min(
          ...node.successors.map(succ => succ.earlyStart - node.earlyFinish)
        );
      }

      const isCritical = Math.abs(totalFloat) < 0.01; // 浮动时间接近0即为关键任务

      taskFloats.set(taskId, {
        taskId,
        totalFloat,
        freeFloat,
        earlyStart: this.getDateFromDays(node.earlyStart),
        earlyFinish: this.getDateFromDays(node.earlyFinish),
        lateStart: this.getDateFromDays(node.lateStart),
        lateFinish: this.getDateFromDays(node.lateFinish),
        isCritical,
      });
    }

    return taskFloats;
  }

  /**
   * 获取依赖关系
   */
  private getDependency(fromId: string, toId: string): Dependency | undefined {
    return this.dependencies.find(
      dep => dep.from === fromId && dep.to === toId
    );
  }

  /**
   * 获取关键依赖
   */
  private getCriticalDependencies(criticalTaskIds: string[]): Dependency[] {
    const criticalSet = new Set(criticalTaskIds);
    return this.dependencies.filter(
      dep => criticalSet.has(dep.from) && criticalSet.has(dep.to)
    ).map(dep => ({
      ...dep,
      isCritical: true,
    }));
  }

  /**
   * 获取项目开始日期
   */
  private getProjectStart(graph: TaskGraph): Date {
    const startDates = this.tasks
      .filter(t => graph.startNodes.some(n => n.id === t.id))
      .map(t => t.startDate);
    return new Date(Math.min(...startDates.map(d => d.getTime())));
  }

  /**
   * 获取项目结束日期
   */
  private getProjectEnd(graph: TaskGraph): Date {
    const endDates = this.tasks
      .filter(t => graph.endNodes.some(n => n.id === t.id))
      .map(t => t.endDate);
    return new Date(Math.max(...endDates.map(d => d.getTime())));
  }

  /**
   * 将天数转换为日期
   */
  private getDateFromDays(days: number): Date {
    const projectStart = this.getProjectStart({
      nodes: new Map(),
      startNodes: [],
      endNodes: [],
      dependencies: []
    } as any);
    return addWorkingDays(projectStart, days, this.workingDays, this.holidays);
  }
}

