/**
 * Canvas 渲染器（用于大数据性能优化）
 */

import { BaseRenderer } from './base-renderer';
import type { Task } from '../types/task';
import type { Dependency } from '../types/dependency';

export class CanvasRenderer extends BaseRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(container: HTMLElement, config: any) {
    super(container, config);

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'gantt-canvas';
    this.canvas.width = this.viewBox.width;
    this.canvas.height = this.viewBox.height;

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('无法创建 Canvas 上下文');
    this.ctx = ctx;

    this.container.appendChild(this.canvas);
  }

  render(): void {
    this.clear();
    this.renderTimeline();
    this.renderTasks(this.config.tasks);
    if (this.config.dependencies) {
      this.renderDependencies(this.config.dependencies);
    }
  }

  renderTasks(tasks: Task[]): void {
    tasks.forEach((task, index) => {
      this.drawTask(task, index);
    });
  }

  renderDependencies(deps: Dependency[]): void {
    deps.forEach(dep => {
      this.drawDependency(dep);
    });
  }

  renderTimeline(): void {
    this.ctx.strokeStyle = this.config.colors?.grid || '#e0e0e0';
    this.ctx.lineWidth = 1;

    const startDate = this.getStartDate();
    const endDate = this.getEndDate();
    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    for (let i = 0; i <= days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);

      const x = this.dateToX(date);

      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.viewBox.height);
      this.ctx.stroke();
    }
  }

  clear(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  destroy(): void {
    this.container.removeChild(this.canvas);
  }

  /**
   * 绘制任务
   */
  private drawTask(task: Task, index: number): void {
    const rect = this.getTaskRect(task, index);
    const color = this.getTaskColor(task);

    // 绘制任务条
    this.ctx.fillStyle = color;
    this.ctx.fillRect(rect.x, rect.y, rect.width, rect.height);

    // 绘制进度
    if (task.progress && task.progress > 0) {
      this.ctx.fillStyle = color;
      this.ctx.globalAlpha = 0.7;
      this.ctx.fillRect(rect.x, rect.y, rect.width * (task.progress / 100), rect.height);
      this.ctx.globalAlpha = 1;
    }

    // 绘制文本
    this.ctx.fillStyle = '#fff';
    this.ctx.font = '12px sans-serif';
    this.ctx.fillText(task.name, rect.x + 5, rect.y + rect.height / 2 + 4);
  }

  /**
   * 绘制依赖线
   */
  private drawDependency(dep: Dependency): void {
    const fromTask = this.config.tasks.find((t: Task) => t.id === dep.from);
    const toTask = this.config.tasks.find((t: Task) => t.id === dep.to);

    if (!fromTask || !toTask) return;

    const fromIndex = this.config.tasks.indexOf(fromTask);
    const toIndex = this.config.tasks.indexOf(toTask);

    const fromRect = this.getTaskRect(fromTask, fromIndex);
    const toRect = this.getTaskRect(toTask, toIndex);

    const startX = fromRect.x + fromRect.width;
    const startY = fromRect.y + fromRect.height / 2;
    const endX = toRect.x;
    const endY = toRect.y + toRect.height / 2;

    this.ctx.strokeStyle = dep.isCritical ? (this.config.colors?.critical || '#e74c3c') : '#999';
    this.ctx.lineWidth = dep.isCritical ? 2 : 1;

    this.ctx.beginPath();
    this.ctx.moveTo(startX, startY);
    const midX = (startX + endX) / 2;
    this.ctx.bezierCurveTo(midX, startY, midX, endY, endX, endY);
    this.ctx.stroke();
  }

  /**
   * 获取 Canvas 元素
   */
  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  resize(): void {
    super.resize();
    this.canvas.width = this.viewBox.width;
    this.canvas.height = this.viewBox.height;
    this.render();
  }
}

