/**
 * 混合渲染器 V2 - 集成虚拟滚动和渲染缓存
 */

import { BaseRenderer } from './base-renderer';
import { SVGRenderer } from './svg-renderer';
import { CanvasRenderer } from './canvas-renderer';
import { RenderCache, BatchUpdateManager } from '../core/render-cache';
import { VirtualScrollManager } from '../core/virtual-scroll-manager';
import type { GanttConfig } from '../types/config';
import type { Task } from '../types/task';
import type { Dependency } from '../types/dependency';

export class HybridRendererV2 extends BaseRenderer {
  private svgRenderer?: SVGRenderer;
  private canvasRenderer?: CanvasRenderer;
  private renderCache: RenderCache;
  private batchManager: BatchUpdateManager;
  private virtualScrollManager?: VirtualScrollManager;
  private currentRenderer: 'svg' | 'canvas' = 'svg';
  private taskThreshold = 100;
  private scrollContainer?: HTMLElement;
  private viewport?: HTMLElement;

  constructor(container: HTMLElement, config: GanttConfig) {
    super(container, config);

    // 初始化缓存和批量更新管理器
    this.renderCache = new RenderCache();
    this.batchManager = new BatchUpdateManager((updates) => {
      this.processBatchUpdates(updates);
    });

    // 设置容器结构
    this.setupContainer();

    // 根据任务数量选择渲染器
    this.selectRenderer();

    // 如果启用虚拟滚动，初始化虚拟滚动管理器
    if (config.enableVirtualScroll && config.tasks.length > 50) {
      this.initVirtualScroll();
    }

    // 预热缓存
    this.renderCache.warmUp(config.tasks, config.dependencies || []);
  }

  /**
   * 设置容器结构
   */
  private setupContainer(): void {
    this.container.style.position = 'relative';
    this.container.style.overflow = 'hidden';

    // 创建滚动容器
    this.scrollContainer = document.createElement('div');
    this.scrollContainer.className = 'gantt-scroll-container';
    this.scrollContainer.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      overflow: auto;
    `;

    // 创建视口
    this.viewport = document.createElement('div');
    this.viewport.className = 'gantt-viewport';
    this.viewport.style.cssText = `
      position: relative;
      will-change: transform;
    `;

    this.scrollContainer.appendChild(this.viewport);
    this.container.appendChild(this.scrollContainer);
  }

  /**
   * 选择合适的渲染器
   */
  private selectRenderer(): void {
    const taskCount = this.config.tasks.length;
    const forceCanvas = this.config.renderType === 'canvas';
    const forceSVG = this.config.renderType === 'svg';

    if (forceSVG || (!forceCanvas && taskCount < this.taskThreshold)) {
      this.switchToSVG();
    } else {
      this.switchToCanvas();
    }
  }

  /**
   * 切换到 SVG 渲染器
   */
  private switchToSVG(): void {
    if (this.currentRenderer === 'svg' && this.svgRenderer) return;

    // 清理 Canvas 渲染器
    if (this.canvasRenderer) {
      this.canvasRenderer.destroy();
      this.canvasRenderer = undefined;
    }

    // 创建 SVG 渲染器
    this.svgRenderer = new SVGRenderer(this.viewport!, this.config);
    this.currentRenderer = 'svg';
  }

  /**
   * 切换到 Canvas 渲染器
   */
  private switchToCanvas(): void {
    if (this.currentRenderer === 'canvas' && this.canvasRenderer) return;

    // 清理 SVG 渲染器
    if (this.svgRenderer) {
      this.svgRenderer.destroy();
      this.svgRenderer = undefined;
    }

    // 创建 Canvas 渲染器
    this.canvasRenderer = new CanvasRenderer(this.viewport!, this.config);
    this.currentRenderer = 'canvas';
  }

  /**
   * 初始化虚拟滚动
   */
  private initVirtualScroll(): void {
    const containerHeight = this.config.height || this.container.clientHeight;
    const itemHeight = this.config.rowHeight || 40;

    this.virtualScrollManager = new VirtualScrollManager(this.config.tasks, {
      containerHeight,
      itemHeight,
      bufferSize: 10,
    });

    // 添加滚动监听
    this.scrollContainer!.addEventListener('scroll', this.handleScroll);

    // 设置内容高度
    const totalHeight = this.virtualScrollManager.getTotalHeight();
    this.viewport!.style.height = `${totalHeight}px`;
  }

  /**
   * 处理滚动事件
   */
  private handleScroll = (event: Event): void => {
    if (!this.virtualScrollManager) return;

    const scrollTop = this.scrollContainer!.scrollTop;
    this.virtualScrollManager.updateScrollPosition(scrollTop);

    // 使用批量更新减少重绘
    this.batchManager.addUpdate('scroll', { scrollTop });
  };

  /**
   * 渲染
   */
  render(): void {
    // 检查是否需要切换渲染器
    this.selectRenderer();

    if (this.virtualScrollManager) {
      this.renderWithVirtualScroll();
    } else {
      this.renderNormal();
    }
  }

  /**
   * 正常渲染（无虚拟滚动）
   */
  private renderNormal(): void {
    const renderer = this.getActiveRenderer();
    if (renderer) {
      renderer.render();
    }
  }

  /**
   * 使用虚拟滚动渲染
   */
  private renderWithVirtualScroll(): void {
    if (!this.virtualScrollManager) return;

    const result = this.virtualScrollManager.getVisibleItems();
    const { visibleItems, offsetY } = result;

    // 创建变换组以优化性能
    const transformGroup = this.getOrCreateTransformGroup();
    transformGroup.style.transform = `translateY(${offsetY}px)`;

    // 渲染可见任务
    const renderer = this.getActiveRenderer();
    if (renderer) {
      // 使用缓存的渲染数据
      const cachedItems = visibleItems.map(task => {
        const cached = this.renderCache.getTaskCache(task.id);
        if (cached) return { task, cached };

        // 如果没有缓存，创建新的渲染数据
        const renderData = this.createTaskRenderData(task);
        this.renderCache.cacheTask(task.id, renderData);
        return { task, cached: renderData };
      });

      renderer.renderTasks(visibleItems);
    }

    // 预加载即将进入视口的任务
    const direction = this.virtualScrollManager.getScrollDirection();
    if (direction !== 'none') {
      const preloadItems = this.virtualScrollManager.preloadItems(direction, 10);
      this.preloadTasks(preloadItems);
    }
  }

  /**
   * 获取或创建变换组
   */
  private getOrCreateTransformGroup(): HTMLElement {
    let group = this.viewport!.querySelector('.gantt-transform-group') as HTMLElement;

    if (!group) {
      group = document.createElement('div');
      group.className = 'gantt-transform-group';
      group.style.cssText = `
        position: absolute;
        top: 0;
        left: 0;
        will-change: transform;
      `;
      this.viewport!.appendChild(group);
    }

    return group;
  }

  /**
   * 创建任务渲染数据
   */
  private createTaskRenderData(task: Task): any {
    const index = this.config.tasks.indexOf(task);
    const rect = this.getTaskRect(task, index);
    const color = this.getTaskColor(task);

    return {
      rect,
      color,
      text: task.name,
      progress: task.progress,
      priority: task.priority,
      isCritical: task.isCritical,
      dependencies: this.getTaskDependencies(task.id),
    };
  }

  /**
   * 获取任务依赖
   */
  private getTaskDependencies(taskId: string): string[] {
    if (!this.config.dependencies) return [];

    return this.config.dependencies
      .filter(dep => dep.from === taskId || dep.to === taskId)
      .map(dep => dep.id);
  }

  /**
   * 预加载任务
   */
  private preloadTasks(tasks: Task[]): void {
    // 使用 requestIdleCallback 在空闲时预加载
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => {
        for (const task of tasks) {
          if (!this.renderCache.getTaskCache(task.id)) {
            const renderData = this.createTaskRenderData(task);
            this.renderCache.cacheTask(task.id, renderData);
          }
        }
      });
    } else {
      // 降级处理
      setTimeout(() => {
        for (const task of tasks) {
          if (!this.renderCache.getTaskCache(task.id)) {
            const renderData = this.createTaskRenderData(task);
            this.renderCache.cacheTask(task.id, renderData);
          }
        }
      }, 100);
    }
  }

  /**
   * 处理批量更新
   */
  private processBatchUpdates(updates: Map<string, any>): void {
    // 收集所有更新并一次性处理
    const hasScroll = updates.has('scroll');
    const hasTaskUpdate = Array.from(updates.keys()).some(key => key.startsWith('task-'));

    if (hasScroll || hasTaskUpdate) {
      // 使用 RAF 确保在下一帧渲染
      requestAnimationFrame(() => {
        this.render();
      });
    }
  }

  /**
   * 获取活动渲染器
   */
  private getActiveRenderer(): SVGRenderer | CanvasRenderer | null {
    return this.currentRenderer === 'svg' ? this.svgRenderer! : this.canvasRenderer!;
  }

  /**
   * 更新任务
   */
  updateTask(taskId: string, updates: Partial<Task>): void {
    // 失效缓存
    this.renderCache.invalidateTasks([taskId]);

    // 添加到批量更新
    this.batchManager.addUpdate(`task-${taskId}`, updates);
  }

  /**
   * 批量更新任务
   */
  updateTasks(updates: Map<string, Partial<Task>>): void {
    // 失效所有相关缓存
    this.renderCache.invalidateTasks(Array.from(updates.keys()));

    // 添加到批量更新
    for (const [taskId, update] of updates) {
      this.batchManager.addUpdate(`task-${taskId}`, update);
    }
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<GanttConfig>): void {
    super.updateConfig(config);

    // 清空缓存
    this.renderCache.clear();

    // 更新渲染器配置
    const renderer = this.getActiveRenderer();
    if (renderer) {
      renderer.updateConfig(config);
    }

    // 重新选择渲染器
    this.selectRenderer();

    // 重新初始化虚拟滚动
    if (config.enableVirtualScroll && !this.virtualScrollManager) {
      this.initVirtualScroll();
    } else if (!config.enableVirtualScroll && this.virtualScrollManager) {
      this.scrollContainer!.removeEventListener('scroll', this.handleScroll);
      this.virtualScrollManager = undefined;
    }
  }

  /**
   * 获取渲染统计
   */
  getRenderStats(): {
    renderer: string;
    cacheStats: ReturnType<RenderCache['getStats']>;
    visibleTasks: number;
    totalTasks: number;
  } {
    const cacheStats = this.renderCache.getStats();
    const visibleTasks = this.virtualScrollManager
      ? this.virtualScrollManager.getVisibleItems().visibleItems.length
      : this.config.tasks.length;

    return {
      renderer: this.currentRenderer,
      cacheStats,
      visibleTasks,
      totalTasks: this.config.tasks.length,
    };
  }

  /**
   * 清理资源
   */
  destroy(): void {
    // 移除事件监听
    if (this.scrollContainer) {
      this.scrollContainer.removeEventListener('scroll', this.handleScroll);
    }

    // 清理渲染器
    if (this.svgRenderer) {
      this.svgRenderer.destroy();
    }
    if (this.canvasRenderer) {
      this.canvasRenderer.destroy();
    }

    // 清理缓存和批量管理器
    this.renderCache.clear();
    this.batchManager.cancel();

    // 清理 DOM
    if (this.container.contains(this.scrollContainer!)) {
      this.container.removeChild(this.scrollContainer!);
    }
  }
}



