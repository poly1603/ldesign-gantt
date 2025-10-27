import { LitElement, html, css, PropertyValueMap } from 'lit';
import { customElement, property, query } from 'lit/decorators.js';
import { createGantt, type GanttChart, type Task, type Dependency, type GanttConfig } from '@ldesign/gantt-core';

/**
 * Gantt Chart Web Component
 * 
 * @element ldesign-gantt
 * 
 * @fires task-click - Triggered when a task is clicked
 * @fires task-update - Triggered when a task is updated
 * @fires task-create - Triggered when a task is created
 * @fires task-delete - Triggered when a task is deleted
 */
@customElement('ldesign-gantt')
export class LDesignGantt extends LitElement {
  static styles = css`
    :host {
      display: block;
      width: 100%;
      height: 100%;
    }

    .gantt-container {
      width: 100%;
      height: 100%;
      position: relative;
    }
  `;

  @property({ type: Array })
  tasks: Task[] = [];

  @property({ type: Array })
  dependencies: Dependency[] = [];

  @property({ type: Object })
  config: Partial<GanttConfig> = {};

  @property({ type: Boolean, attribute: 'enable-virtual-scroll' })
  enableVirtualScroll = true;

  @property({ type: Boolean, attribute: 'enable-critical-path' })
  enableCriticalPath = false;

  @property({ type: Boolean, attribute: 'enable-drag' })
  enableDrag = true;

  @property({ type: String, attribute: 'time-scale' })
  timeScale: 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year' = 'day';

  @query('.gantt-container')
  private container!: HTMLElement;

  private gantt?: GanttChart;

  protected firstUpdated(_changedProperties: PropertyValueMap<any> | Map<PropertyKey, unknown>): void {
    this.initGantt();
  }

  protected updated(changedProperties: PropertyValueMap<any> | Map<PropertyKey, unknown>): void {
    if (this.gantt) {
      let needsUpdate = false;

      if (changedProperties.has('tasks')) {
        this.gantt.updateConfig({ tasks: this.tasks });
        needsUpdate = true;
      }

      if (changedProperties.has('dependencies')) {
        this.gantt.updateConfig({ dependencies: this.dependencies });
        needsUpdate = true;
      }

      if (changedProperties.has('timeScale')) {
        this.gantt.updateConfig({ timeScale: this.timeScale });
        needsUpdate = true;
      }

      if (needsUpdate) {
        this.gantt.render();
      }
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.destroyGantt();
  }

  private initGantt(): void {
    if (!this.container || this.gantt) return;

    try {
      const config: GanttConfig = {
        ...this.config,
        tasks: this.tasks,
        dependencies: this.dependencies,
        enableVirtualScroll: this.enableVirtualScroll,
        enableCriticalPath: this.enableCriticalPath,
        enableDrag: this.enableDrag,
        timeScale: this.timeScale,

        onTaskClick: (task: Task) => {
          this.dispatchEvent(new CustomEvent('task-click', {
            detail: task,
            bubbles: true,
            composed: true,
          }));
        },

        onTaskUpdate: (task: Task, changes: Partial<Task>) => {
          this.dispatchEvent(new CustomEvent('task-update', {
            detail: { task, changes },
            bubbles: true,
            composed: true,
          }));
        },

        onTaskCreate: (task: Task) => {
          this.dispatchEvent(new CustomEvent('task-create', {
            detail: task,
            bubbles: true,
            composed: true,
          }));
        },

        onTaskDelete: (taskId: string) => {
          this.dispatchEvent(new CustomEvent('task-delete', {
            detail: { taskId },
            bubbles: true,
            composed: true,
          }));
        },
      };

      this.gantt = createGantt(this.container, config);
    } catch (error) {
      console.error('Failed to initialize Gantt:', error);
    }
  }

  private destroyGantt(): void {
    if (this.gantt) {
      this.gantt.destroy();
      this.gantt = undefined;
    }
  }

  /**
   * Zoom in the timeline
   */
  zoomIn(): void {
    this.gantt?.zoomIn();
  }

  /**
   * Zoom out the timeline
   */
  zoomOut(): void {
    this.gantt?.zoomOut();
  }

  /**
   * Export to PNG
   */
  async exportToPNG(): Promise<Blob | undefined> {
    return this.gantt?.exportToPNG();
  }

  /**
   * Export to PDF
   */
  async exportToPDF(): Promise<Blob | undefined> {
    return this.gantt?.exportToPDF();
  }

  /**
   * Export to Excel
   */
  exportToExcel(): Blob | undefined {
    return this.gantt?.exportToExcel();
  }

  /**
   * Get critical path
   */
  getCriticalPath() {
    return this.gantt?.getCriticalPath();
  }

  /**
   * Refresh the gantt chart
   */
  refresh(): void {
    this.gantt?.render();
  }

  render() {
    return html`
      <div class="gantt-container"></div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ldesign-gantt': LDesignGantt;
  }
}

