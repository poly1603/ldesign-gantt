/**
 * 混合渲染器 - 根据任务数量自动切换 SVG/Canvas
 */

import { BaseRenderer } from './base-renderer';
import { SVGRenderer } from './svg-renderer';
import { CanvasRenderer } from './canvas-renderer';
import type { Task } from '../types/task';
import type { Dependency } from '../types/dependency';

const CANVAS_THRESHOLD = 100; // 超过100个任务使用 Canvas

export class HybridRenderer extends BaseRenderer {
  private activeRenderer: SVGRenderer | CanvasRenderer;
  private useCanvas = false;

  constructor(container: HTMLElement, config: any) {
    super(container, config);

    // 根据任务数量选择渲染器
    this.useCanvas = this.shouldUseCanvas();
    this.activeRenderer = this.useCanvas
      ? new CanvasRenderer(container, config)
      : new SVGRenderer(container, config);
  }

  render(): void {
    // 检查是否需要切换渲染器
    const shouldUseCanvas = this.shouldUseCanvas();
    if (shouldUseCanvas !== this.useCanvas) {
      this.switchRenderer(shouldUseCanvas);
    }

    this.activeRenderer.render();
  }

  renderTasks(tasks: Task[]): void {
    this.activeRenderer.renderTasks(tasks);
  }

  renderDependencies(deps: Dependency[]): void {
    this.activeRenderer.renderDependencies(deps);
  }

  renderTimeline(): void {
    this.activeRenderer.renderTimeline();
  }

  clear(): void {
    this.activeRenderer.clear();
  }

  destroy(): void {
    this.activeRenderer.destroy();
  }

  /**
   * 判断是否应该使用 Canvas
   */
  private shouldUseCanvas(): boolean {
    if (this.config.renderType === 'canvas') return true;
    if (this.config.renderType === 'svg') return false;

    // hybrid 模式：根据任务数量自动判断
    return this.config.tasks.length >= CANVAS_THRESHOLD;
  }

  /**
   * 切换渲染器
   */
  private switchRenderer(useCanvas: boolean): void {
    this.activeRenderer.destroy();
    this.useCanvas = useCanvas;
    this.activeRenderer = useCanvas
      ? new CanvasRenderer(this.container, this.config)
      : new SVGRenderer(this.container, this.config);
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<any>): void {
    super.updateConfig(config);
    this.activeRenderer.updateConfig(config);
  }

  /**
   * 调整大小
   */
  resize(): void {
    super.resize();
    this.activeRenderer.resize();
  }

  /**
   * 获取当前渲染器
   */
  getActiveRenderer(): SVGRenderer | CanvasRenderer {
    return this.activeRenderer;
  }
}

