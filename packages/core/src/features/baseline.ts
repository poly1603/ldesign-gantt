/**
 * 基线管理 - 计划与实际对比
 */

import type { Task } from '../types/task';
import type { Milestone } from '../types/milestone';
import { generateId } from '../utils/helpers';
import { getDaysDifference } from '../utils/date-utils';

export interface BaselineTask {
  id: string;
  taskId: string;
  plannedStartDate: Date;
  plannedEndDate: Date;
  plannedDuration: number;
  plannedProgress: number;
  plannedCost?: number;
}

export interface BaselineMilestone {
  id: string;
  milestoneId: string;
  plannedDate: Date;
}

export interface Baseline {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  createdBy?: string;
  tasks: BaselineTask[];
  milestones: BaselineMilestone[];
  projectStart: Date;
  projectEnd: Date;
  totalCost?: number;
}

export interface VarianceAnalysis {
  taskId: string;
  taskName: string;
  scheduleVariance: number; // 进度偏差（天数）
  startVariance: number; // 开始时间偏差
  endVariance: number; // 结束时间偏差
  progressVariance: number; // 进度偏差（百分比）
  costVariance?: number; // 成本偏差
  status: 'ahead' | 'on-track' | 'behind' | 'at-risk';
}

export interface BaselineComparison {
  baseline: Baseline;
  currentTasks: Task[];
  variances: VarianceAnalysis[];
  summary: {
    totalTasks: number;
    onTrack: number;
    ahead: number;
    behind: number;
    atRisk: number;
    averageDelay: number;
    projectDelay: number;
  };
}

export class BaselineManager {
  private baselines: Map<string, Baseline> = new Map();
  private activeBaselineId?: string;

  /**
   * 创建基线
   */
  createBaseline(
    name: string,
    tasks: Task[],
    milestones: Milestone[] = [],
    options: {
      description?: string;
      createdBy?: string;
    } = {}
  ): Baseline {
    // 计算项目起止时间
    let projectStart = new Date(8640000000000000); // Max date
    let projectEnd = new Date(-8640000000000000); // Min date

    for (const task of tasks) {
      if (task.startDate < projectStart) {
        projectStart = task.startDate;
      }
      if (task.endDate > projectEnd) {
        projectEnd = task.endDate;
      }
    }

    // 创建基线任务
    const baselineTasks: BaselineTask[] = tasks.map(task => ({
      id: generateId('baseline-task'),
      taskId: task.id,
      plannedStartDate: new Date(task.startDate),
      plannedEndDate: new Date(task.endDate),
      plannedDuration: task.duration,
      plannedProgress: task.progress,
      plannedCost: task.cost,
    }));

    // 创建基线里程碑
    const baselineMilestones: BaselineMilestone[] = milestones.map(milestone => ({
      id: generateId('baseline-milestone'),
      milestoneId: milestone.id,
      plannedDate: new Date(milestone.date),
    }));

    const baseline: Baseline = {
      id: generateId('baseline'),
      name,
      description: options.description,
      createdAt: new Date(),
      createdBy: options.createdBy,
      tasks: baselineTasks,
      milestones: baselineMilestones,
      projectStart: new Date(projectStart),
      projectEnd: new Date(projectEnd),
      totalCost: baselineTasks.reduce((sum, t) => sum + (t.plannedCost || 0), 0),
    };

    this.baselines.set(baseline.id, baseline);

    // 如果是第一个基线，设为活动基线
    if (this.baselines.size === 1) {
      this.activeBaselineId = baseline.id;
    }

    return baseline;
  }

  /**
   * 比较基线与当前状态
   */
  compareWithBaseline(
    baselineId: string,
    currentTasks: Task[]
  ): BaselineComparison | null {
    const baseline = this.baselines.get(baselineId);
    if (!baseline) return null;

    const taskMap = new Map<string, Task>();
    for (const task of currentTasks) {
      taskMap.set(task.id, task);
    }

    const variances: VarianceAnalysis[] = [];
    let onTrack = 0;
    let ahead = 0;
    let behind = 0;
    let atRisk = 0;
    let totalDelay = 0;

    for (const baselineTask of baseline.tasks) {
      const currentTask = taskMap.get(baselineTask.taskId);
      if (!currentTask) continue;

      // 计算偏差
      const startVariance = getDaysDifference(
        baselineTask.plannedStartDate,
        currentTask.startDate
      );

      const endVariance = getDaysDifference(
        baselineTask.plannedEndDate,
        currentTask.endDate
      );

      const scheduleVariance = endVariance; // 主要关注结束时间偏差
      const progressVariance = currentTask.progress - baselineTask.plannedProgress;
      const costVariance = currentTask.cost
        ? (currentTask.cost - (baselineTask.plannedCost || 0))
        : undefined;

      // 判断状态
      let status: VarianceAnalysis['status'] = 'on-track';

      if (scheduleVariance < -3) {
        status = 'ahead';
        ahead++;
      } else if (scheduleVariance > 7) {
        status = 'at-risk';
        atRisk++;
      } else if (scheduleVariance > 3) {
        status = 'behind';
        behind++;
      } else {
        onTrack++;
      }

      // 如果进度严重落后，也标记为风险
      if (progressVariance < -20 && status !== 'at-risk') {
        status = 'behind';
        behind++;
        onTrack--;
      }

      totalDelay += Math.max(0, scheduleVariance);

      variances.push({
        taskId: currentTask.id,
        taskName: currentTask.name,
        scheduleVariance,
        startVariance,
        endVariance,
        progressVariance,
        costVariance,
        status,
      });
    }

    // 计算项目整体延期
    const currentProjectEnd = Math.max(
      ...currentTasks.map(t => t.endDate.getTime())
    );
    const projectDelay = getDaysDifference(
      baseline.projectEnd,
      new Date(currentProjectEnd)
    );

    return {
      baseline,
      currentTasks,
      variances,
      summary: {
        totalTasks: variances.length,
        onTrack,
        ahead,
        behind,
        atRisk,
        averageDelay: variances.length > 0 ? totalDelay / variances.length : 0,
        projectDelay,
      },
    };
  }

  /**
   * 获取任务的基线数据
   */
  getTaskBaseline(taskId: string, baselineId?: string): BaselineTask | null {
    const id = baselineId || this.activeBaselineId;
    if (!id) return null;

    const baseline = this.baselines.get(id);
    if (!baseline) return null;

    return baseline.tasks.find(t => t.taskId === taskId) || null;
  }

  /**
   * 设置活动基线
   */
  setActiveBaseline(baselineId: string): boolean {
    if (this.baselines.has(baselineId)) {
      this.activeBaselineId = baselineId;
      return true;
    }
    return false;
  }

  /**
   * 获取活动基线
   */
  getActiveBaseline(): Baseline | null {
    return this.activeBaselineId
      ? this.baselines.get(this.activeBaselineId) || null
      : null;
  }

  /**
   * 获取所有基线
   */
  getAllBaselines(): Baseline[] {
    return Array.from(this.baselines.values());
  }

  /**
   * 删除基线
   */
  deleteBaseline(baselineId: string): boolean {
    const deleted = this.baselines.delete(baselineId);

    // 如果删除的是活动基线，选择另一个
    if (deleted && baselineId === this.activeBaselineId) {
      const baselines = this.getAllBaselines();
      this.activeBaselineId = baselines.length > 0 ? baselines[0].id : undefined;
    }

    return deleted;
  }

  /**
   * 生成偏差报告
   */
  generateVarianceReport(comparison: BaselineComparison): string {
    const { variances, summary } = comparison;

    const lines: string[] = [
      `基线对比报告: ${comparison.baseline.name}`,
      `创建时间: ${comparison.baseline.createdAt.toLocaleDateString()}`,
      '',
      '汇总信息:',
      `- 总任务数: ${summary.totalTasks}`,
      `- 正常: ${summary.onTrack} (${(summary.onTrack / summary.totalTasks * 100).toFixed(1)}%)`,
      `- 提前: ${summary.ahead} (${(summary.ahead / summary.totalTasks * 100).toFixed(1)}%)`,
      `- 延迟: ${summary.behind} (${(summary.behind / summary.totalTasks * 100).toFixed(1)}%)`,
      `- 风险: ${summary.atRisk} (${(summary.atRisk / summary.totalTasks * 100).toFixed(1)}%)`,
      `- 平均延迟: ${summary.averageDelay.toFixed(1)} 天`,
      `- 项目延期: ${summary.projectDelay} 天`,
      '',
      '详细偏差:',
    ];

    // 按状态分组
    const grouped = {
      'at-risk': [] as VarianceAnalysis[],
      'behind': [] as VarianceAnalysis[],
      'ahead': [] as VarianceAnalysis[],
      'on-track': [] as VarianceAnalysis[],
    };

    for (const variance of variances) {
      grouped[variance.status].push(variance);
    }

    // 先显示风险和延迟的任务
    for (const status of ['at-risk', 'behind', 'ahead'] as const) {
      const items = grouped[status];
      if (items.length === 0) continue;

      lines.push('');
      lines.push(`${this.getStatusLabel(status)} (${items.length}):`);

      for (const item of items) {
        lines.push(
          `  - ${item.taskName}: ` +
          `进度偏差 ${item.scheduleVariance > 0 ? '+' : ''}${item.scheduleVariance}天, ` +
          `进度 ${item.progressVariance > 0 ? '+' : ''}${item.progressVariance}%`
        );
      }
    }

    return lines.join('\n');
  }

  /**
   * 获取状态标签
   */
  private getStatusLabel(status: VarianceAnalysis['status']): string {
    const labels = {
      'on-track': '✅ 正常',
      'ahead': '🚀 提前',
      'behind': '⚠️ 延迟',
      'at-risk': '🚨 风险',
    };
    return labels[status];
  }

  /**
   * 导出基线数据
   */
  exportBaseline(baselineId: string): string | null {
    const baseline = this.baselines.get(baselineId);
    if (!baseline) return null;

    return JSON.stringify(baseline, null, 2);
  }

  /**
   * 导入基线数据
   */
  importBaseline(data: string): Baseline {
    const baseline = JSON.parse(data);

    // 转换日期字符串为 Date 对象
    baseline.createdAt = new Date(baseline.createdAt);
    baseline.projectStart = new Date(baseline.projectStart);
    baseline.projectEnd = new Date(baseline.projectEnd);

    for (const task of baseline.tasks) {
      task.plannedStartDate = new Date(task.plannedStartDate);
      task.plannedEndDate = new Date(task.plannedEndDate);
    }

    for (const milestone of baseline.milestones) {
      milestone.plannedDate = new Date(milestone.plannedDate);
    }

    this.baselines.set(baseline.id, baseline);
    return baseline;
  }
}



