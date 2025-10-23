/**
 * GanttChart 主类 - 企业级甘特图核心
 */

import type { GanttConfig } from '../types/config';
import type { Task, TaskCreate, TaskUpdate } from '../types/task';
import type { Dependency, DependencyCreate } from '../types/dependency';
import type { Milestone } from '../types/milestone';
import type { CPMResult } from '../types/cpm';
import { HybridRenderer } from '../renderers/hybrid-renderer';
import { TaskManager } from './task-manager';
import { ResourceManager } from './resource-manager';
import { CPMCalculator } from '../algorithms/cpm';
import { generateId, deepClone } from '../utils/helpers';

export class GanttChart {
  private container: HTMLElement;
  private config: GanttConfig;
  private id: string;

  // 管理器
  private taskManager: TaskManager;
  private resourceManager: ResourceManager;

  // 渲染器
  private renderer: HybridRenderer;

  // 算法
  private cpmCalculator?: CPMCalculator;

  // 状态
  private isDisposed = false;

  constructor(container: HTMLElement, config: GanttConfig) {
    if (!container) {
      throw new Error('容器元素不能为空');
    }

    this.container = container;
    this.config = this.mergeDefaultConfig(config);
    this.id = generateId('gantt');

    // 初始化管理器
    this.taskManager = new TaskManager(this.config.tasks);
    this.resourceManager = new ResourceManager(
      this.config.resources || [],
      this.config.tasks
    );

    // 创建渲染器
    this.renderer = new HybridRenderer(this.container, this.config);

    // 初始化
    this.init();
  }

  /**
   * 初始化
   */
  private init(): void {
    try {
      // 计算关键路径
      if (this.config.enableCriticalPath && this.config.dependencies) {
        this.calculateCriticalPath();
      }

      // 渲染
      this.render();

      // 触发回调
      if (this.config.onRenderComplete) {
        this.config.onRenderComplete();
      }
    } catch (error) {
      if (this.config.onError) {
        this.config.onError(error as Error);
      } else {
        console.error('甘特图初始化失败:', error);
      }
    }
  }

  /**
   * 渲染甘特图
   */
  render(): void {
    if (this.isDisposed) {
      throw new Error('甘特图已被销毁');
    }

    this.renderer.render();
  }

  /**
   * 获取所有任务
   */
  getTasks(): Task[] {
    return this.taskManager.getTasks();
  }

  /**
   * 获取任务
   */
  getTask(id: string): Task | undefined {
    return this.taskManager.getTask(id);
  }

  /**
   * 添加任务
   */
  addTask(taskData: TaskCreate): Task {
    const task = this.taskManager.addTask(taskData);

    // 更新配置
    this.config.tasks = this.taskManager.getTasks();

    // 重新渲染
    this.render();

    // 触发回调
    if (this.config.onTaskCreate) {
      this.config.onTaskCreate(task);
    }

    return task;
  }

  /**
   * 更新任务
   */
  updateTask(id: string, updates: TaskUpdate): Task | null {
    const task = this.taskManager.updateTask(id, updates);

    if (!task) return null;

    // 更新配置
    this.config.tasks = this.taskManager.getTasks();

    // 重新计算关键路径
    if (this.config.enableCriticalPath) {
      this.calculateCriticalPath();
    }

    // 重新渲染
    this.render();

    // 触发回调
    if (this.config.onTaskUpdate) {
      this.config.onTaskUpdate(task, updates);
    }

    return task;
  }

  /**
   * 删除任务
   */
  removeTask(id: string): boolean {
    const success = this.taskManager.removeTask(id);

    if (success) {
      // 更新配置
      this.config.tasks = this.taskManager.getTasks();

      // 重新渲染
      this.render();

      // 触发回调
      if (this.config.onTaskDelete) {
        this.config.onTaskDelete(id);
      }
    }

    return success;
  }

  /**
   * 添加依赖
   */
  addDependency(depData: DependencyCreate): Dependency {
    const dependency: Dependency = {
      ...depData,
      id: generateId('dep'),
    };

    if (!this.config.dependencies) {
      this.config.dependencies = [];
    }

    this.config.dependencies.push(dependency);

    // 重新计算关键路径
    if (this.config.enableCriticalPath) {
      this.calculateCriticalPath();
    }

    // 重新渲染
    this.render();

    // 触发回调
    if (this.config.onDependencyCreate) {
      this.config.onDependencyCreate(dependency);
    }

    return dependency;
  }

  /**
   * 删除依赖
   */
  removeDependency(id: string): boolean {
    if (!this.config.dependencies) return false;

    const index = this.config.dependencies.findIndex(d => d.id === id);
    if (index === -1) return false;

    this.config.dependencies.splice(index, 1);

    // 重新计算关键路径
    if (this.config.enableCriticalPath) {
      this.calculateCriticalPath();
    }

    // 重新渲染
    this.render();

    // 触发回调
    if (this.config.onDependencyDelete) {
      this.config.onDependencyDelete(id);
    }

    return true;
  }

  /**
   * 计算关键路径
   */
  calculateCriticalPath(): CPMResult | null {
    if (!this.config.dependencies || this.config.dependencies.length === 0) {
      return null;
    }

    try {
      this.cpmCalculator = new CPMCalculator(
        this.config.tasks,
        this.config.dependencies,
        this.config.workingDays,
        this.config.holidays
      );

      const result = this.cpmCalculator.calculate();

      // 更新任务的关键路径标记
      for (const task of result.criticalTasks) {
        this.taskManager.updateTask(task.id, {
          isCritical: true,
          earlyStart: task.earlyStart,
          earlyFinish: task.earlyFinish,
          lateStart: task.lateStart,
          lateFinish: task.lateFinish,
          float: task.float,
        });
      }

      // 更新依赖的关键路径标记
      for (const dep of result.criticalDependencies) {
        const index = this.config.dependencies.findIndex(d => d.id === dep.id);
        if (index !== -1) {
          this.config.dependencies[index].isCritical = true;
        }
      }

      return result;
    } catch (error) {
      console.error('关键路径计算失败:', error);
      return null;
    }
  }

  /**
   * 获取关键路径
   */
  getCriticalPath(): CPMResult | null {
    return this.calculateCriticalPath();
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<GanttConfig>): void {
    this.config = { ...this.config, ...config };
    this.renderer.updateConfig(config);
    this.render();
  }

  /**
   * 导出为 PNG
   */
  async exportToPNG(): Promise<Blob> {
    const { PngExporter } = await import('../exporters/png-exporter');
    const exporter = new PngExporter();
    return exporter.export(this);
  }

  /**
   * 导出为 PDF
   */
  async exportToPDF(): Promise<Blob> {
    const { PdfExporter } = await import('../exporters/pdf-exporter');
    const exporter = new PdfExporter();
    return exporter.export(this);
  }

  /**
   * 导出为 Excel
   */
  exportToExcel(): Blob {
    const tasks = this.getTasks();
    const csvLines = [
      ['ID', '名称', '开始日期', '结束日期', '工期', '进度', '状态', '优先级'].join(',')
    ];

    for (const task of tasks) {
      csvLines.push([
        task.id,
        task.name,
        task.startDate.toLocaleDateString(),
        task.endDate.toLocaleDateString(),
        task.duration,
        task.progress,
        task.status || '',
        task.priority || ''
      ].join(','));
    }

    const csv = csvLines.join('\n');
    return new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  }

  /**
   * 缩放
   */
  zoomIn(): void {
    const scales = ['hour', 'day', 'week', 'month', 'quarter', 'year'];
    const currentIndex = scales.indexOf(this.config.timeScale || 'day');

    if (currentIndex > 0) {
      const newScale = scales[currentIndex - 1] as any;
      this.updateConfig({ timeScale: newScale });

      if (this.config.onZoomChange) {
        this.config.onZoomChange(newScale);
      }
    }
  }

  /**
   * 缩小
   */
  zoomOut(): void {
    const scales = ['hour', 'day', 'week', 'month', 'quarter', 'year'];
    const currentIndex = scales.indexOf(this.config.timeScale || 'day');

    if (currentIndex < scales.length - 1) {
      const newScale = scales[currentIndex + 1] as any;
      this.updateConfig({ timeScale: newScale });

      if (this.config.onZoomChange) {
        this.config.onZoomChange(newScale);
      }
    }
  }

  /**
   * 销毁
   */
  destroy(): void {
    if (this.isDisposed) return;

    this.renderer.destroy();
    this.taskManager.clear();
    this.resourceManager.clear();

    this.isDisposed = true;
  }

  /**
   * 获取渲染器
   */
  getRenderer(): HybridRenderer {
    return this.renderer;
  }

  /**
   * 获取 ID
   */
  getId(): string {
    return this.id;
  }

  /**
   * 合并默认配置
   */
  private mergeDefaultConfig(config: GanttConfig): GanttConfig {
    return {
      timeScale: 'day',
      workingDays: [1, 2, 3, 4, 5],
      holidays: [],
      workHoursPerDay: 8,
      renderType: 'hybrid',
      rowHeight: 40,
      columnWidth: 40,
      sidebarWidth: 200,
      enableDrag: true,
      enableResize: true,
      enableDependencyCreate: false,
      enableVirtualScroll: false,
      enableTodayLine: true,
      enableGridLines: true,
      enableProgress: true,
      enableCriticalPath: true,
      enableBaseline: false,
      readonly: false,
      snapToGrid: true,
      theme: 'light',
      colors: {
        primary: '#3498db',
        success: '#27ae60',
        warning: '#f39c12',
        danger: '#e74c3c',
        critical: '#e74c3c',
        background: '#ffffff',
        grid: '#e0e0e0',
        today: '#ff0000',
        weekend: '#f5f5f5',
        text: '#333333',
        border: '#cccccc',
      },
      ...config,
    };
  }
}

/**
 * 创建甘特图实例
 */
export function createGantt(
  container: HTMLElement | string,
  config: GanttConfig
): GanttChart {
  const element = typeof container === 'string'
    ? document.querySelector(container) as HTMLElement
    : container;

  if (!element) {
    throw new Error('找不到容器元素');
  }

  return new GanttChart(element, config);
}

