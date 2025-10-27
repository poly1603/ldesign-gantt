/**
 * 渲染器基类
 */

import type { GanttConfig, ViewBox, Point } from '../types/config';
import type { Task } from '../types/task';
import type { Dependency } from '../types/dependency';
import type { Milestone } from '../types/milestone';
import { getDaysDifference } from '../utils/date-utils';

export abstract class BaseRenderer {
  protected container: HTMLElement;
  protected config: GanttConfig;
  protected viewBox: ViewBox;
  protected pixelsPerDay: number = 40;

  constructor(container: HTMLElement, config: GanttConfig) {
    this.container = container;
    this.config = config;

    // 初始化视图盒子
    this.viewBox = {
      x: 0,
      y: 0,
      width: container.clientWidth || 800,
      height: container.clientHeight || 600,
    };

    this.calculatePixelsPerDay();
  }

  /**
   * 渲染甘特图
   */
  abstract render(): void;

  /**
   * 渲染任务
   */
  abstract renderTasks(tasks: Task[]): void;

  /**
   * 渲染依赖关系
   */
  abstract renderDependencies(deps: Dependency[]): void;

  /**
   * 渲染时间轴
   */
  abstract renderTimeline(): void;

  /**
   * 清空渲染内容
   */
  abstract clear(): void;

  /**
   * 销毁渲染器
   */
  abstract destroy(): void;

  /**
   * 更新配置
   */
  updateConfig(config: Partial<GanttConfig>): void {
    this.config = { ...this.config, ...config };
    this.calculatePixelsPerDay();
  }

  /**
   * 更新视图盒子
   */
  updateViewBox(viewBox: Partial<ViewBox>): void {
    this.viewBox = { ...this.viewBox, ...viewBox };
  }

  /**
   * 计算每天像素数
   */
  protected calculatePixelsPerDay(): void {
    const columnWidth = this.config.columnWidth || 40;
    const scale = this.config.timeScale || 'day';

    switch (scale) {
      case 'hour':
        this.pixelsPerDay = columnWidth * 24;
        break;
      case 'day':
        this.pixelsPerDay = columnWidth;
        break;
      case 'week':
        this.pixelsPerDay = columnWidth / 7;
        break;
      case 'month':
        this.pixelsPerDay = columnWidth / 30;
        break;
      case 'quarter':
        this.pixelsPerDay = columnWidth / 90;
        break;
      case 'year':
        this.pixelsPerDay = columnWidth / 365;
        break;
      default:
        this.pixelsPerDay = columnWidth;
    }
  }

  /**
   * 日期转 X 坐标
   */
  dateToX(date: Date): number {
    const startDate = this.getStartDate();
    const days = getDaysDifference(startDate, date);
    return days * this.pixelsPerDay + (this.config.sidebarWidth || 200);
  }

  /**
   * X 坐标转日期
   */
  xToDate(x: number): Date {
    const startDate = this.getStartDate();
    const days = (x - (this.config.sidebarWidth || 200)) / this.pixelsPerDay;
    const date = new Date(startDate);
    date.setDate(date.getDate() + days);
    return date;
  }

  /**
   * 任务索引转 Y 坐标
   */
  taskToY(taskIndex: number): number {
    const rowHeight = this.config.rowHeight || 40;
    const headerHeight = 60; // 时间轴头部高度
    return headerHeight + taskIndex * rowHeight;
  }

  /**
   * Y 坐标转任务索引
   */
  yToTaskIndex(y: number): number {
    const rowHeight = this.config.rowHeight || 40;
    const headerHeight = 60;
    return Math.floor((y - headerHeight) / rowHeight);
  }

  /**
   * 获取任务矩形区域
   */
  getTaskRect(task: Task, taskIndex: number): { x: number; y: number; width: number; height: number } {
    const x = this.dateToX(task.startDate);
    const y = this.taskToY(taskIndex);
    const width = getDaysDifference(task.startDate, task.endDate) * this.pixelsPerDay;
    const height = (this.config.rowHeight || 40) * 0.6; // 60% 的行高

    return {
      x,
      y: y + (this.config.rowHeight || 40) * 0.2, // 垂直居中
      width: Math.max(width, 5), // 最小宽度
      height,
    };
  }

  /**
   * 获取开始日期
   */
  protected getStartDate(): Date {
    if (this.config.startDate) {
      return this.config.startDate;
    }

    // 自动计算
    const dates = this.config.tasks.map(t => t.startDate);
    if (dates.length === 0) return new Date();

    const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
    // 往前推一周
    minDate.setDate(minDate.getDate() - 7);
    return minDate;
  }

  /**
   * 获取结束日期
   */
  protected getEndDate(): Date {
    if (this.config.endDate) {
      return this.config.endDate;
    }

    // 自动计算
    const dates = this.config.tasks.map(t => t.endDate);
    if (dates.length === 0) return new Date();

    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
    // 往后推一周
    maxDate.setDate(maxDate.getDate() + 7);
    return maxDate;
  }

  /**
   * 获取任务颜色
   */
  protected getTaskColor(task: Task): string {
    if (task.color) return task.color;
    if (task.isCritical) return this.config.colors?.critical || '#e74c3c';

    switch (task.status) {
      case 'completed':
        return this.config.colors?.success || '#27ae60';
      case 'in-progress':
        return this.config.colors?.primary || '#3498db';
      case 'blocked':
        return this.config.colors?.danger || '#e74c3c';
      case 'todo':
      default:
        return this.config.colors?.warning || '#95a5a6';
    }
  }

  /**
   * 检查是否在视口内
   */
  protected isInViewport(x: number, y: number, width: number, height: number): boolean {
    return !(
      x + width < this.viewBox.x ||
      x > this.viewBox.x + this.viewBox.width ||
      y + height < this.viewBox.y ||
      y > this.viewBox.y + this.viewBox.height
    );
  }

  /**
   * 获取容器尺寸
   */
  getSize(): { width: number; height: number } {
    return {
      width: this.container.clientWidth,
      height: this.container.clientHeight,
    };
  }

  /**
   * 调整大小
   */
  resize(): void {
    const { width, height } = this.getSize();
    this.updateViewBox({ width, height });
  }
}

