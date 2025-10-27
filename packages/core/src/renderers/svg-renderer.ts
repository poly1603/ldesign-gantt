/**
 * SVG 渲染器
 */

import { BaseRenderer } from './base-renderer';
import type { Task } from '../types/task';
import type { Dependency } from '../types/dependency';
import { createSVGElement, setSVGAttributes, SVG_NS } from '../utils/helpers';

export class SVGRenderer extends BaseRenderer {
  private svgElement: SVGSVGElement;
  private mainGroup: SVGGElement;
  private timelineGroup: SVGGElement;
  private tasksGroup: SVGGElement;
  private dependenciesGroup: SVGGElement;
  private milestonesGroup: SVGGElement;

  constructor(container: HTMLElement, config: any) {
    super(container, config);

    // 创建 SVG 元素
    this.svgElement = createSVGElement('svg', {
      width: '100%',
      height: '100%',
      class: 'gantt-svg',
    });

    // 创建主分组
    this.mainGroup = createSVGElement('g', { class: 'gantt-main' });
    this.timelineGroup = createSVGElement('g', { class: 'gantt-timeline' });
    this.tasksGroup = createSVGElement('g', { class: 'gantt-tasks' });
    this.dependenciesGroup = createSVGElement('g', { class: 'gantt-dependencies' });
    this.milestonesGroup = createSVGElement('g', { class: 'gantt-milestones' });

    // 组装
    this.mainGroup.appendChild(this.timelineGroup);
    this.mainGroup.appendChild(this.dependenciesGroup); // 依赖线在任务下方
    this.mainGroup.appendChild(this.tasksGroup);
    this.mainGroup.appendChild(this.milestonesGroup);
    this.svgElement.appendChild(this.mainGroup);

    this.container.appendChild(this.svgElement);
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
      const taskGroup = this.createTaskElement(task, index);
      this.tasksGroup.appendChild(taskGroup);
    });
  }

  renderDependencies(deps: Dependency[]): void {
    deps.forEach(dep => {
      const line = this.createDependencyLine(dep);
      if (line) {
        this.dependenciesGroup.appendChild(line);
      }
    });
  }

  renderTimeline(): void {
    // 简单实现：渲染时间刻度
    const startDate = this.getStartDate();
    const endDate = this.getEndDate();
    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    for (let i = 0; i <= days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);

      const x = this.dateToX(date);
      const y = 0;

      // 绘制刻度线
      const line = createSVGElement('line', {
        x1: x,
        y1: y,
        x2: x,
        y2: this.viewBox.height,
        stroke: this.config.colors?.grid || '#e0e0e0',
        'stroke-width': 1,
      });

      this.timelineGroup.appendChild(line);
    }
  }

  clear(): void {
    this.timelineGroup.innerHTML = '';
    this.tasksGroup.innerHTML = '';
    this.dependenciesGroup.innerHTML = '';
    this.milestonesGroup.innerHTML = '';
  }

  destroy(): void {
    this.container.removeChild(this.svgElement);
  }

  /**
   * 创建任务元素
   */
  private createTaskElement(task: Task, index: number): SVGGElement {
    const group = createSVGElement('g', {
      class: 'gantt-task',
      'data-task-id': task.id,
    });

    const rect = this.getTaskRect(task, index);
    const color = this.getTaskColor(task);

    // 任务条
    const taskBar = createSVGElement('rect', {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      fill: color,
      rx: 3,
      ry: 3,
      class: 'task-bar',
    });
    group.appendChild(taskBar);

    // 进度条
    if (task.progress && task.progress > 0) {
      const progressBar = createSVGElement('rect', {
        x: rect.x,
        y: rect.y,
        width: rect.width * (task.progress / 100),
        height: rect.height,
        fill: color,
        opacity: 0.7,
        rx: 3,
        ry: 3,
        class: 'progress-bar',
      });
      group.appendChild(progressBar);
    }

    // 任务名称
    const text = createSVGElement('text', {
      x: rect.x + 5,
      y: rect.y + rect.height / 2 + 4,
      fill: '#fff',
      'font-size': 12,
      class: 'task-text',
    });
    text.textContent = task.name;
    group.appendChild(text);

    return group;
  }

  /**
   * 创建依赖线
   */
  private createDependencyLine(dep: Dependency): SVGPathElement | null {
    const fromTask = this.config.tasks.find(t => t.id === dep.from);
    const toTask = this.config.tasks.find(t => t.id === dep.to);

    if (!fromTask || !toTask) return null;

    const fromIndex = this.config.tasks.indexOf(fromTask);
    const toIndex = this.config.tasks.indexOf(toTask);

    const fromRect = this.getTaskRect(fromTask, fromIndex);
    const toRect = this.getTaskRect(toTask, toIndex);

    // 简化：FS 类型，从右到左
    const startX = fromRect.x + fromRect.width;
    const startY = fromRect.y + fromRect.height / 2;
    const endX = toRect.x;
    const endY = toRect.y + toRect.height / 2;

    // 贝塞尔曲线
    const midX = (startX + endX) / 2;
    const path = `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;

    const pathElement = createSVGElement('path', {
      d: path,
      stroke: dep.isCritical ? (this.config.colors?.critical || '#e74c3c') : '#999',
      'stroke-width': dep.isCritical ? 2 : 1,
      fill: 'none',
      class: 'dependency-line',
    });

    return pathElement;
  }

  /**
   * 获取 SVG 元素
   */
  getSVGElement(): SVGSVGElement {
    return this.svgElement;
  }
}

