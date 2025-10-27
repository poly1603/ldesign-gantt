/**
 * 增强版拖拽交互 - 磁吸对齐、实时预览、多选拖拽
 */

import type { Task } from '../types/task';
import type { GanttConfig } from '../types/config';
import { addWorkingDays, getWorkingDaysBetween } from '../utils/date-utils';

export interface DragState {
  isDragging: boolean;
  dragType: 'move' | 'resize-start' | 'resize-end' | 'dependency' | null;
  targetTask: Task | null;
  originalData: {
    startDate: Date;
    endDate: Date;
    duration: number;
  } | null;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  selectedTasks: Task[];
  ghostElement?: HTMLElement;
  snapPoints: number[];
}

export interface DragOptions {
  snapToGrid: boolean;
  snapThreshold: number; // 磁吸阈值（像素）
  showGhost: boolean; // 显示拖拽预览
  multiSelect: boolean; // 支持多选
  constrainToParent: boolean; // 限制在父任务范围内
  minDuration: number; // 最小任务时长（天）
  maxDuration: number; // 最大任务时长（天）
  onDragStart?: (task: Task, event: MouseEvent) => boolean;
  onDrag?: (task: Task, delta: { x: number; y: number }) => void;
  onDragEnd?: (task: Task, changes: Partial<Task>) => void;
}

export class DragDropManager {
  private container: HTMLElement;
  private config: GanttConfig;
  private options: DragOptions;
  private state: DragState = {
    isDragging: false,
    dragType: null,
    targetTask: null,
    originalData: null,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
    selectedTasks: [],
    snapPoints: [],
  };

  private pixelsPerDay = 30; // 每天的像素数
  private rowHeight = 40;

  constructor(container: HTMLElement, config: GanttConfig, options: Partial<DragOptions> = {}) {
    this.container = container;
    this.config = config;
    this.options = {
      snapToGrid: options.snapToGrid !== false,
      snapThreshold: options.snapThreshold || 10,
      showGhost: options.showGhost !== false,
      multiSelect: options.multiSelect !== false,
      constrainToParent: options.constrainToParent !== false,
      minDuration: options.minDuration || 1,
      maxDuration: options.maxDuration || 365,
      onDragStart: options.onDragStart,
      onDrag: options.onDrag,
      onDragEnd: options.onDragEnd,
    };

    this.init();
  }

  /**
   * 初始化拖拽
   */
  private init(): void {
    this.container.addEventListener('mousedown', this.handleMouseDown);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('mouseup', this.handleMouseUp);

    // 阻止默认拖拽行为
    this.container.addEventListener('dragstart', (e) => e.preventDefault());

    // 计算磁吸点
    this.calculateSnapPoints();
  }

  /**
   * 计算磁吸点（基于现有任务的开始和结束时间）
   */
  private calculateSnapPoints(): void {
    const points = new Set<number>();

    for (const task of this.config.tasks) {
      const startX = this.dateToX(task.startDate);
      const endX = this.dateToX(task.endDate);

      points.add(startX);
      points.add(endX);
    }

    // 添加网格点
    if (this.config.snapToGrid) {
      const gridSize = this.pixelsPerDay;
      const viewWidth = this.container.clientWidth;

      for (let x = 0; x < viewWidth; x += gridSize) {
        points.add(x);
      }
    }

    this.state.snapPoints = Array.from(points).sort((a, b) => a - b);
  }

  /**
   * 处理鼠标按下
   */
  private handleMouseDown = (event: MouseEvent): void => {
    const target = event.target as HTMLElement;
    const taskElement = target.closest('.gantt-task') as HTMLElement;

    if (!taskElement) return;

    const taskId = taskElement.dataset.taskId;
    if (!taskId) return;

    const task = this.config.tasks.find(t => t.id === taskId);
    if (!task || this.config.readonly) return;

    // 检查拖拽权限
    if (this.options.onDragStart && !this.options.onDragStart(task, event)) {
      return;
    }

    // 判断拖拽类型
    const rect = taskElement.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const resizeHandleSize = 10;

    let dragType: DragState['dragType'] = 'move';

    if (x < resizeHandleSize) {
      dragType = 'resize-start';
    } else if (x > rect.width - resizeHandleSize) {
      dragType = 'resize-end';
    }

    // 初始化拖拽状态
    this.state = {
      isDragging: true,
      dragType,
      targetTask: task,
      originalData: {
        startDate: new Date(task.startDate),
        endDate: new Date(task.endDate),
        duration: task.duration,
      },
      startX: event.clientX,
      startY: event.clientY,
      currentX: event.clientX,
      currentY: event.clientY,
      selectedTasks: this.getSelectedTasks(task),
      snapPoints: this.state.snapPoints,
    };

    // 创建拖拽预览
    if (this.options.showGhost) {
      this.createGhostElement(taskElement);
    }

    // 添加拖拽样式
    document.body.style.cursor = this.getCursor(dragType);
    taskElement.classList.add('dragging');

    event.preventDefault();
    event.stopPropagation();
  };

  /**
   * 处理鼠标移动
   */
  private handleMouseMove = (event: MouseEvent): void => {
    if (!this.state.isDragging || !this.state.targetTask) return;

    this.state.currentX = event.clientX;
    this.state.currentY = event.clientY;

    const deltaX = this.state.currentX - this.state.startX;
    const deltaY = this.state.currentY - this.state.startY;

    // 更新预览位置
    if (this.state.ghostElement) {
      this.updateGhostPosition(deltaX, deltaY);
    }

    // 计算新的日期
    const newDates = this.calculateNewDates(deltaX);

    // 实时更新（如果配置了）
    if (this.options.onDrag) {
      this.options.onDrag(this.state.targetTask, { x: deltaX, y: deltaY });
    }

    // 显示对齐指示线
    this.showAlignmentGuides(newDates);
  };

  /**
   * 处理鼠标松开
   */
  private handleMouseUp = (event: MouseEvent): void => {
    if (!this.state.isDragging || !this.state.targetTask) return;

    const deltaX = this.state.currentX - this.state.startX;
    const newDates = this.calculateNewDates(deltaX);

    // 应用更改
    const changes: Partial<Task> = {
      startDate: newDates.startDate,
      endDate: newDates.endDate,
      duration: newDates.duration,
    };

    // 更新任务
    if (this.state.dragType === 'move') {
      // 移动所有选中的任务
      for (const task of this.state.selectedTasks) {
        const taskDelta = task === this.state.targetTask ? 0 :
          getWorkingDaysBetween(
            this.state.targetTask.startDate,
            task.startDate,
            this.config.workingDays || [1, 2, 3, 4, 5],
            this.config.holidays || []
          );

        const taskChanges = {
          startDate: addWorkingDays(
            newDates.startDate,
            taskDelta,
            this.config.workingDays || [1, 2, 3, 4, 5],
            this.config.holidays || []
          ),
          endDate: addWorkingDays(
            newDates.endDate,
            taskDelta,
            this.config.workingDays || [1, 2, 3, 4, 5],
            this.config.holidays || []
          ),
        };

        this.updateTask(task, taskChanges);
      }
    } else {
      // 只更新目标任务
      this.updateTask(this.state.targetTask, changes);
    }

    // 清理
    this.cleanup();

    // 触发回调
    if (this.options.onDragEnd) {
      this.options.onDragEnd(this.state.targetTask, changes);
    }
  };

  /**
   * 计算新的日期
   */
  private calculateNewDates(deltaX: number): {
    startDate: Date;
    endDate: Date;
    duration: number;
  } {
    if (!this.state.originalData || !this.state.targetTask) {
      throw new Error('Invalid drag state');
    }

    const daysDelta = Math.round(deltaX / this.pixelsPerDay);
    let startDate = new Date(this.state.originalData.startDate);
    let endDate = new Date(this.state.originalData.endDate);
    let duration = this.state.originalData.duration;

    switch (this.state.dragType) {
      case 'move':
        // 移动整个任务
        startDate = addWorkingDays(
          startDate,
          daysDelta,
          this.config.workingDays || [1, 2, 3, 4, 5],
          this.config.holidays || []
        );
        endDate = addWorkingDays(
          endDate,
          daysDelta,
          this.config.workingDays || [1, 2, 3, 4, 5],
          this.config.holidays || []
        );
        break;

      case 'resize-start':
        // 调整开始时间
        startDate = addWorkingDays(
          startDate,
          daysDelta,
          this.config.workingDays || [1, 2, 3, 4, 5],
          this.config.holidays || []
        );
        duration = getWorkingDaysBetween(
          startDate,
          endDate,
          this.config.workingDays || [1, 2, 3, 4, 5],
          this.config.holidays || []
        );

        // 限制最小时长
        if (duration < this.options.minDuration) {
          startDate = addWorkingDays(
            endDate,
            -this.options.minDuration,
            this.config.workingDays || [1, 2, 3, 4, 5],
            this.config.holidays || []
          );
          duration = this.options.minDuration;
        }
        break;

      case 'resize-end':
        // 调整结束时间
        endDate = addWorkingDays(
          endDate,
          daysDelta,
          this.config.workingDays || [1, 2, 3, 4, 5],
          this.config.holidays || []
        );
        duration = getWorkingDaysBetween(
          startDate,
          endDate,
          this.config.workingDays || [1, 2, 3, 4, 5],
          this.config.holidays || []
        );

        // 限制最小时长
        if (duration < this.options.minDuration) {
          endDate = addWorkingDays(
            startDate,
            this.options.minDuration,
            this.config.workingDays || [1, 2, 3, 4, 5],
            this.config.holidays || []
          );
          duration = this.options.minDuration;
        }
        break;
    }

    // 限制最大时长
    if (duration > this.options.maxDuration) {
      duration = this.options.maxDuration;
      endDate = addWorkingDays(
        startDate,
        duration,
        this.config.workingDays || [1, 2, 3, 4, 5],
        this.config.holidays || []
      );
    }

    // 应用磁吸
    if (this.options.snapToGrid) {
      const snapResult = this.applySnapping({ startDate, endDate, duration });
      return snapResult;
    }

    return { startDate, endDate, duration };
  }

  /**
   * 应用磁吸
   */
  private applySnapping(dates: {
    startDate: Date;
    endDate: Date;
    duration: number;
  }): { startDate: Date; endDate: Date; duration: number } {
    const startX = this.dateToX(dates.startDate);
    const endX = this.dateToX(dates.endDate);

    // 找到最近的磁吸点
    const snappedStartX = this.findNearestSnapPoint(startX);
    const snappedEndX = this.findNearestSnapPoint(endX);

    // 转换回日期
    const snappedStartDate = this.xToDate(snappedStartX);
    const snappedEndDate = this.xToDate(snappedEndX);

    return {
      startDate: snappedStartDate,
      endDate: snappedEndDate,
      duration: getWorkingDaysBetween(
        snappedStartDate,
        snappedEndDate,
        this.config.workingDays || [1, 2, 3, 4, 5],
        this.config.holidays || []
      ),
    };
  }

  /**
   * 找到最近的磁吸点
   */
  private findNearestSnapPoint(x: number): number {
    let nearest = x;
    let minDistance = Infinity;

    for (const point of this.state.snapPoints) {
      const distance = Math.abs(x - point);

      if (distance < this.options.snapThreshold && distance < minDistance) {
        nearest = point;
        minDistance = distance;
      }
    }

    return nearest;
  }

  /**
   * 创建拖拽预览元素
   */
  private createGhostElement(taskElement: HTMLElement): void {
    const ghost = taskElement.cloneNode(true) as HTMLElement;
    ghost.classList.add('gantt-task-ghost');
    ghost.style.cssText = `
      position: fixed;
      opacity: 0.5;
      pointer-events: none;
      z-index: 1000;
      left: ${taskElement.getBoundingClientRect().left}px;
      top: ${taskElement.getBoundingClientRect().top}px;
      width: ${taskElement.offsetWidth}px;
      height: ${taskElement.offsetHeight}px;
    `;

    document.body.appendChild(ghost);
    this.state.ghostElement = ghost;
  }

  /**
   * 更新预览位置
   */
  private updateGhostPosition(deltaX: number, deltaY: number): void {
    if (!this.state.ghostElement || !this.state.targetTask) return;

    const taskElement = this.container.querySelector(
      `[data-task-id="${this.state.targetTask.id}"]`
    ) as HTMLElement;

    if (!taskElement) return;

    const rect = taskElement.getBoundingClientRect();

    this.state.ghostElement.style.left = `${rect.left + deltaX}px`;
    this.state.ghostElement.style.top = `${rect.top + deltaY}px`;
  }

  /**
   * 显示对齐指示线
   */
  private showAlignmentGuides(newDates: {
    startDate: Date;
    endDate: Date;
  }): void {
    // 移除旧的指示线
    this.container.querySelectorAll('.alignment-guide').forEach(el => el.remove());

    const startX = this.dateToX(newDates.startDate);
    const endX = this.dateToX(newDates.endDate);

    // 检查是否对齐其他任务
    for (const task of this.config.tasks) {
      if (task === this.state.targetTask) continue;

      const taskStartX = this.dateToX(task.startDate);
      const taskEndX = this.dateToX(task.endDate);

      // 开始时间对齐
      if (Math.abs(startX - taskStartX) < this.options.snapThreshold) {
        this.createAlignmentGuide(taskStartX, 'start');
      }
      if (Math.abs(startX - taskEndX) < this.options.snapThreshold) {
        this.createAlignmentGuide(taskEndX, 'end');
      }

      // 结束时间对齐
      if (Math.abs(endX - taskStartX) < this.options.snapThreshold) {
        this.createAlignmentGuide(taskStartX, 'start');
      }
      if (Math.abs(endX - taskEndX) < this.options.snapThreshold) {
        this.createAlignmentGuide(taskEndX, 'end');
      }
    }
  }

  /**
   * 创建对齐指示线
   */
  private createAlignmentGuide(x: number, type: 'start' | 'end'): void {
    const guide = document.createElement('div');
    guide.className = `alignment-guide alignment-guide-${type}`;
    guide.style.cssText = `
      position: absolute;
      left: ${x}px;
      top: 0;
      width: 1px;
      height: 100%;
      background-color: ${type === 'start' ? '#2ecc71' : '#e74c3c'};
      pointer-events: none;
      z-index: 100;
    `;

    this.container.appendChild(guide);
  }

  /**
   * 获取选中的任务
   */
  private getSelectedTasks(primaryTask: Task): Task[] {
    if (!this.options.multiSelect) {
      return [primaryTask];
    }

    // 获取所有选中的任务元素
    const selectedElements = this.container.querySelectorAll('.gantt-task.selected');
    const selectedTasks: Task[] = [];

    selectedElements.forEach(el => {
      const taskId = (el as HTMLElement).dataset.taskId;
      const task = this.config.tasks.find(t => t.id === taskId);
      if (task) {
        selectedTasks.push(task);
      }
    });

    // 确保主任务在列表中
    if (!selectedTasks.includes(primaryTask)) {
      selectedTasks.push(primaryTask);
    }

    return selectedTasks;
  }

  /**
   * 更新任务
   */
  private updateTask(task: Task, changes: Partial<Task>): void {
    Object.assign(task, changes);
  }

  /**
   * 获取光标样式
   */
  private getCursor(dragType: DragState['dragType']): string {
    switch (dragType) {
      case 'move':
        return 'move';
      case 'resize-start':
      case 'resize-end':
        return 'ew-resize';
      default:
        return 'default';
    }
  }

  /**
   * 日期转换为 X 坐标
   */
  private dateToX(date: Date): number {
    const startDate = this.getViewStartDate();
    const days = getWorkingDaysBetween(
      startDate,
      date,
      this.config.workingDays || [1, 2, 3, 4, 5],
      this.config.holidays || []
    );

    return days * this.pixelsPerDay;
  }

  /**
   * X 坐标转换为日期
   */
  private xToDate(x: number): Date {
    const startDate = this.getViewStartDate();
    const days = Math.round(x / this.pixelsPerDay);

    return addWorkingDays(
      startDate,
      days,
      this.config.workingDays || [1, 2, 3, 4, 5],
      this.config.holidays || []
    );
  }

  /**
   * 获取视图开始日期
   */
  private getViewStartDate(): Date {
    return this.config.startDate ||
      new Date(Math.min(...this.config.tasks.map(t => t.startDate.getTime())));
  }

  /**
   * 清理拖拽状态
   */
  private cleanup(): void {
    // 移除预览元素
    if (this.state.ghostElement) {
      this.state.ghostElement.remove();
    }

    // 移除对齐指示线
    this.container.querySelectorAll('.alignment-guide').forEach(el => el.remove());

    // 移除拖拽样式
    this.container.querySelectorAll('.dragging').forEach(el => {
      el.classList.remove('dragging');
    });

    // 重置光标
    document.body.style.cursor = '';

    // 重置状态
    this.state = {
      isDragging: false,
      dragType: null,
      targetTask: null,
      originalData: null,
      startX: 0,
      startY: 0,
      currentX: 0,
      currentY: 0,
      selectedTasks: [],
      snapPoints: this.state.snapPoints,
    };
  }

  /**
   * 销毁
   */
  destroy(): void {
    this.container.removeEventListener('mousedown', this.handleMouseDown);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);

    this.cleanup();
  }
}



