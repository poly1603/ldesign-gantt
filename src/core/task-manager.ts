/**
 * 任务管理器
 */

import type { Task, TaskCreate, TaskUpdate } from '../types/task';
import { generateId, deepClone } from '../utils/helpers';

export class TaskManager {
  private tasks: Map<string, Task> = new Map();
  private taskTree: Map<string, string[]> = new Map(); // parent -> children

  constructor(tasks: Task[] = []) {
    this.initTasks(tasks);
  }

  /**
   * 初始化任务
   */
  private initTasks(tasks: Task[]): void {
    for (const task of tasks) {
      this.tasks.set(task.id, deepClone(task));

      // 构建树结构
      if (task.parent) {
        const siblings = this.taskTree.get(task.parent) || [];
        siblings.push(task.id);
        this.taskTree.set(task.parent, siblings);
      }
    }
  }

  /**
   * 获取所有任务
   */
  getTasks(): Task[] {
    return Array.from(this.tasks.values());
  }

  /**
   * 获取任务
   */
  getTask(id: string): Task | undefined {
    return this.tasks.get(id);
  }

  /**
   * 添加任务
   */
  addTask(taskData: TaskCreate): Task {
    const task: Task = {
      ...taskData,
      id: generateId('task'),
      progress: taskData.progress || 0,
      duration: taskData.duration || 1,
    };

    this.tasks.set(task.id, task);

    // 更新树结构
    if (task.parent) {
      const siblings = this.taskTree.get(task.parent) || [];
      siblings.push(task.id);
      this.taskTree.set(task.parent, siblings);
    }

    return deepClone(task);
  }

  /**
   * 更新任务
   */
  updateTask(id: string, updates: TaskUpdate): Task | null {
    const task = this.tasks.get(id);
    if (!task) return null;

    const updatedTask = { ...task, ...updates };
    this.tasks.set(id, updatedTask);

    // 如果父任务变了，更新树结构
    if (updates.parent !== undefined && updates.parent !== task.parent) {
      // 从旧父任务移除
      if (task.parent) {
        const oldSiblings = this.taskTree.get(task.parent) || [];
        this.taskTree.set(
          task.parent,
          oldSiblings.filter(sid => sid !== id)
        );
      }

      // 添加到新父任务
      if (updates.parent) {
        const newSiblings = this.taskTree.get(updates.parent) || [];
        newSiblings.push(id);
        this.taskTree.set(updates.parent, newSiblings);
      }
    }

    return deepClone(updatedTask);
  }

  /**
   * 删除任务
   */
  removeTask(id: string): boolean {
    const task = this.tasks.get(id);
    if (!task) return false;

    // 删除任务
    this.tasks.delete(id);

    // 从树结构移除
    if (task.parent) {
      const siblings = this.taskTree.get(task.parent) || [];
      this.taskTree.set(
        task.parent,
        siblings.filter(sid => sid !== id)
      );
    }

    // 递归删除子任务
    const children = this.taskTree.get(id) || [];
    for (const childId of children) {
      this.removeTask(childId);
    }
    this.taskTree.delete(id);

    return true;
  }

  /**
   * 获取子任务
   */
  getChildren(parentId: string): Task[] {
    const childIds = this.taskTree.get(parentId) || [];
    return childIds.map(id => this.tasks.get(id)!).filter(Boolean);
  }

  /**
   * 获取所有后代任务
   */
  getDescendants(parentId: string): Task[] {
    const descendants: Task[] = [];
    const stack = [parentId];

    while (stack.length > 0) {
      const currentId = stack.pop()!;
      const children = this.getChildren(currentId);

      for (const child of children) {
        descendants.push(child);
        stack.push(child.id);
      }
    }

    return descendants;
  }

  /**
   * 获取父任务链
   */
  getAncestors(taskId: string): Task[] {
    const ancestors: Task[] = [];
    let current = this.tasks.get(taskId);

    while (current && current.parent) {
      const parent = this.tasks.get(current.parent);
      if (parent) {
        ancestors.unshift(parent);
        current = parent;
      } else {
        break;
      }
    }

    return ancestors;
  }

  /**
   * 获取根任务
   */
  getRootTasks(): Task[] {
    return this.getTasks().filter(task => !task.parent);
  }

  /**
   * 折叠/展开任务
   */
  toggleCollapse(taskId: string): boolean {
    const task = this.tasks.get(taskId);
    if (!task || !task.collapsible) return false;

    task.collapsed = !task.collapsed;
    return task.collapsed;
  }

  /**
   * 获取可见任务（考虑折叠状态）
   */
  getVisibleTasks(): Task[] {
    const visible: Task[] = [];
    const rootTasks = this.getRootTasks();

    const traverse = (task: Task) => {
      visible.push(task);

      if (!task.collapsed) {
        const children = this.getChildren(task.id);
        for (const child of children) {
          traverse(child);
        }
      }
    };

    for (const root of rootTasks) {
      traverse(root);
    }

    return visible;
  }

  /**
   * 清空所有任务
   */
  clear(): void {
    this.tasks.clear();
    this.taskTree.clear();
  }

  /**
   * 获取任务数量
   */
  getCount(): number {
    return this.tasks.size;
  }
}

