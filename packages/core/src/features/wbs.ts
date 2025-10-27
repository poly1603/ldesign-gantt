/**
 * WBS (Work Breakdown Structure) 工作分解结构
 */

import type { Task } from '../types/task';
import { generateId } from '../utils/helpers';

export interface WBSNode {
  id: string;
  code: string; // WBS 编码，如 1.2.3
  name: string;
  description?: string;
  level: number;
  parent?: string;
  children: string[];
  taskId?: string; // 关联的任务 ID
  deliverables?: string[]; // 交付物
  estimatedHours?: number;
  actualHours?: number;
  responsible?: string; // 负责人
  status?: 'pending' | 'in-progress' | 'completed';
}

export interface WBSOptions {
  maxDepth?: number;
  autoCode?: boolean; // 自动生成 WBS 编码
  prefix?: string; // 编码前缀
}

export class WBSManager {
  private nodes: Map<string, WBSNode> = new Map();
  private taskMapping: Map<string, string> = new Map(); // taskId -> nodeId
  private options: Required<WBSOptions>;

  constructor(options: WBSOptions = {}) {
    this.options = {
      maxDepth: options.maxDepth || 6,
      autoCode: options.autoCode !== false,
      prefix: options.prefix || '',
    };
  }

  /**
   * 创建 WBS 节点
   */
  createNode(data: Partial<WBSNode>, parentId?: string): WBSNode {
    const level = parentId ? (this.nodes.get(parentId)?.level || 0) + 1 : 1;

    if (level > this.options.maxDepth) {
      throw new Error(`超过最大层级限制 (${this.options.maxDepth})`);
    }

    const node: WBSNode = {
      id: generateId('wbs'),
      code: '',
      name: data.name || '未命名节点',
      description: data.description,
      level,
      parent: parentId,
      children: [],
      taskId: data.taskId,
      deliverables: data.deliverables || [],
      estimatedHours: data.estimatedHours,
      actualHours: data.actualHours,
      responsible: data.responsible,
      status: data.status || 'pending',
    };

    // 生成 WBS 编码
    if (this.options.autoCode) {
      node.code = this.generateWBSCode(node, parentId);
    } else {
      node.code = data.code || '';
    }

    // 添加到父节点
    if (parentId) {
      const parent = this.nodes.get(parentId);
      if (parent) {
        parent.children.push(node.id);
      }
    }

    // 保存节点
    this.nodes.set(node.id, node);

    // 建立任务映射
    if (node.taskId) {
      this.taskMapping.set(node.taskId, node.id);
    }

    return node;
  }

  /**
   * 从任务列表生成 WBS
   */
  generateFromTasks(tasks: Task[]): WBSNode[] {
    const rootNodes: WBSNode[] = [];
    const taskMap = new Map<string, Task>();

    // 构建任务映射
    for (const task of tasks) {
      taskMap.set(task.id, task);
    }

    // 递归创建 WBS 节点
    const createWBSFromTask = (task: Task, parentId?: string): WBSNode => {
      const node = this.createNode({
        name: task.name,
        taskId: task.id,
        estimatedHours: task.duration * 8, // 假设每天8小时
        status: this.getStatusFromProgress(task.progress),
      }, parentId);

      // 处理子任务
      const childTasks = tasks.filter(t => t.parent === task.id);
      for (const childTask of childTasks) {
        createWBSFromTask(childTask, node.id);
      }

      return node;
    };

    // 从根任务开始
    const rootTasks = tasks.filter(t => !t.parent);
    for (const rootTask of rootTasks) {
      rootNodes.push(createWBSFromTask(rootTask));
    }

    return rootNodes;
  }

  /**
   * 生成 WBS 编码
   */
  private generateWBSCode(node: WBSNode, parentId?: string): string {
    if (!parentId) {
      // 根节点
      const rootCount = this.getRootNodes().length;
      return `${this.options.prefix}${rootCount + 1}`;
    }

    const parent = this.nodes.get(parentId);
    if (!parent) return '';

    const siblingCount = parent.children.length;
    return `${parent.code}.${siblingCount}`;
  }

  /**
   * 根据进度获取状态
   */
  private getStatusFromProgress(progress: number): WBSNode['status'] {
    if (progress === 0) return 'pending';
    if (progress === 100) return 'completed';
    return 'in-progress';
  }

  /**
   * 获取根节点
   */
  getRootNodes(): WBSNode[] {
    return Array.from(this.nodes.values()).filter(node => !node.parent);
  }

  /**
   * 获取节点的所有子节点（递归）
   */
  getDescendants(nodeId: string): WBSNode[] {
    const descendants: WBSNode[] = [];
    const node = this.nodes.get(nodeId);

    if (!node) return descendants;

    const traverse = (n: WBSNode) => {
      for (const childId of n.children) {
        const child = this.nodes.get(childId);
        if (child) {
          descendants.push(child);
          traverse(child);
        }
      }
    };

    traverse(node);
    return descendants;
  }

  /**
   * 获取节点路径
   */
  getNodePath(nodeId: string): WBSNode[] {
    const path: WBSNode[] = [];
    let current = this.nodes.get(nodeId);

    while (current) {
      path.unshift(current);
      current = current.parent ? this.nodes.get(current.parent) : undefined;
    }

    return path;
  }

  /**
   * 计算节点的汇总数据
   */
  calculateRollup(nodeId: string): {
    totalEstimatedHours: number;
    totalActualHours: number;
    completionRate: number;
    childCount: number;
  } {
    const node = this.nodes.get(nodeId);
    if (!node) {
      return {
        totalEstimatedHours: 0,
        totalActualHours: 0,
        completionRate: 0,
        childCount: 0,
      };
    }

    let totalEstimatedHours = node.estimatedHours || 0;
    let totalActualHours = node.actualHours || 0;
    let completedCount = 0;
    let totalCount = 1;

    if (node.status === 'completed') {
      completedCount = 1;
    }

    // 递归计算子节点
    const descendants = this.getDescendants(nodeId);
    for (const descendant of descendants) {
      totalEstimatedHours += descendant.estimatedHours || 0;
      totalActualHours += descendant.actualHours || 0;
      totalCount++;

      if (descendant.status === 'completed') {
        completedCount++;
      }
    }

    return {
      totalEstimatedHours,
      totalActualHours,
      completionRate: totalCount > 0 ? (completedCount / totalCount) * 100 : 0,
      childCount: descendants.length,
    };
  }

  /**
   * 导出 WBS 结构
   */
  export(): string {
    const lines: string[] = [];

    const exportNode = (node: WBSNode, indent: string = '') => {
      const rollup = this.calculateRollup(node.id);
      lines.push(
        `${indent}${node.code} ${node.name} ` +
        `[${rollup.totalEstimatedHours}h, ${rollup.completionRate.toFixed(0)}%]`
      );

      for (const childId of node.children) {
        const child = this.nodes.get(childId);
        if (child) {
          exportNode(child, indent + '  ');
        }
      }
    };

    const roots = this.getRootNodes();
    for (const root of roots) {
      exportNode(root);
    }

    return lines.join('\n');
  }

  /**
   * 生成 WBS 字典
   */
  generateDictionary(): Map<string, {
    node: WBSNode;
    path: string;
    rollup: ReturnType<typeof this.calculateRollup>;
  }> {
    const dictionary = new Map();

    for (const [id, node] of this.nodes) {
      const path = this.getNodePath(id)
        .map(n => n.name)
        .join(' > ');

      dictionary.set(node.code, {
        node,
        path,
        rollup: this.calculateRollup(id),
      });
    }

    return dictionary;
  }

  /**
   * 清空所有节点
   */
  clear(): void {
    this.nodes.clear();
    this.taskMapping.clear();
  }
}



