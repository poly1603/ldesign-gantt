/**
 * Excel 导出器 - 支持丰富的 Excel 格式导出
 */

import type { Task } from '../types/task';
import type { Dependency } from '../types/dependency';
import type { Milestone } from '../types/milestone';
import type { Resource } from '../types/resource';
import type { GanttChart } from '../core/gantt-chart';

export interface ExcelExportOptions {
  includeGanttChart?: boolean; // 包含甘特图表
  includeResources?: boolean; // 包含资源表
  includeDependencies?: boolean; // 包含依赖表
  includeMilestones?: boolean; // 包含里程碑表
  includeWBS?: boolean; // 包含 WBS 结构
  dateFormat?: string; // 日期格式
  language?: 'en' | 'zh';
}

export class ExcelExporter {
  private options: Required<ExcelExportOptions>;

  constructor(options: ExcelExportOptions = {}) {
    this.options = {
      includeGanttChart: options.includeGanttChart !== false,
      includeResources: options.includeResources !== false,
      includeDependencies: options.includeDependencies !== false,
      includeMilestones: options.includeMilestones !== false,
      includeWBS: options.includeWBS !== false,
      dateFormat: options.dateFormat || 'YYYY-MM-DD',
      language: options.language || 'zh',
    };
  }

  /**
   * 导出为 Excel
   */
  async export(gantt: GanttChart): Promise<Blob> {
    // 动态导入 ExcelJS
    const ExcelJS = await import('exceljs');
    const workbook = new ExcelJS.Workbook();

    // 设置工作簿属性
    workbook.creator = 'LDesign Gantt';
    workbook.created = new Date();
    workbook.modified = new Date();

    // 获取数据
    const tasks = gantt.getTasks();
    const config = gantt['config'];
    const dependencies = config.dependencies || [];
    const milestones = config.milestones || [];
    const resources = config.resources || [];

    // 创建任务表
    this.createTaskSheet(workbook, tasks);

    // 创建甘特图表
    if (this.options.includeGanttChart) {
      this.createGanttChartSheet(workbook, tasks);
    }

    // 创建资源表
    if (this.options.includeResources && resources.length > 0) {
      this.createResourceSheet(workbook, resources, tasks);
    }

    // 创建依赖表
    if (this.options.includeDependencies && dependencies.length > 0) {
      this.createDependencySheet(workbook, dependencies, tasks);
    }

    // 创建里程碑表
    if (this.options.includeMilestones && milestones.length > 0) {
      this.createMilestoneSheet(workbook, milestones);
    }

    // 创建 WBS 表
    if (this.options.includeWBS) {
      this.createWBSSheet(workbook, tasks);
    }

    // 生成 Excel 文件
    const buffer = await workbook.xlsx.writeBuffer();
    return new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
  }

  /**
   * 创建任务表
   */
  private createTaskSheet(workbook: any, tasks: Task[]): void {
    const sheet = workbook.addWorksheet(this.t('任务列表'));

    // 设置列
    sheet.columns = [
      { header: this.t('ID'), key: 'id', width: 15 },
      { header: this.t('任务名称'), key: 'name', width: 30 },
      { header: this.t('开始日期'), key: 'startDate', width: 15 },
      { header: this.t('结束日期'), key: 'endDate', width: 15 },
      { header: this.t('工期'), key: 'duration', width: 10 },
      { header: this.t('进度'), key: 'progress', width: 10 },
      { header: this.t('状态'), key: 'status', width: 15 },
      { header: this.t('优先级'), key: 'priority', width: 10 },
      { header: this.t('资源'), key: 'resources', width: 20 },
      { header: this.t('成本'), key: 'cost', width: 15 },
      { header: this.t('父任务'), key: 'parent', width: 15 },
    ];

    // 添加数据
    for (const task of tasks) {
      sheet.addRow({
        id: task.id,
        name: task.name,
        startDate: this.formatDate(task.startDate),
        endDate: this.formatDate(task.endDate),
        duration: `${task.duration} ${this.t('天')}`,
        progress: `${task.progress}%`,
        status: this.t(task.status || '-'),
        priority: this.t(task.priority || '-'),
        resources: task.resources?.join(', ') || '-',
        cost: task.cost ? `¥${task.cost.toLocaleString()}` : '-',
        parent: task.parent || '-',
      });
    }

    // 设置样式
    this.applyTableStyle(sheet);
  }

  /**
   * 创建甘特图表
   */
  private createGanttChartSheet(workbook: any, tasks: Task[]): void {
    const sheet = workbook.addWorksheet(this.t('甘特图'));

    // 计算时间范围
    const minDate = new Date(Math.min(...tasks.map(t => t.startDate.getTime())));
    const maxDate = new Date(Math.max(...tasks.map(t => t.endDate.getTime())));
    const totalDays = Math.ceil((maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));

    // 设置列（任务名 + 日期列）
    const columns = [
      { header: this.t('任务'), key: 'name', width: 30 }
    ];

    // 添加日期列
    for (let i = 0; i <= totalDays; i++) {
      const date = new Date(minDate);
      date.setDate(date.getDate() + i);
      columns.push({
        header: this.formatDate(date, 'MM/DD'),
        key: `day${i}`,
        width: 5,
      });
    }

    sheet.columns = columns;

    // 添加任务行
    for (const task of tasks) {
      const row: any = { name: task.name };

      // 计算任务在时间轴上的位置
      const startOffset = Math.floor((task.startDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
      const endOffset = Math.floor((task.endDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));

      // 填充甘特条
      for (let i = startOffset; i <= endOffset; i++) {
        row[`day${i}`] = '█';
      }

      const addedRow = sheet.addRow(row);

      // 设置甘特条颜色
      for (let i = startOffset; i <= endOffset; i++) {
        const cell = addedRow.getCell(i + 2); // +2 因为第一列是任务名
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: this.getTaskColor(task) },
        };
      }
    }

    // 设置条件格式（周末高亮）
    for (let i = 0; i <= totalDays; i++) {
      const date = new Date(minDate);
      date.setDate(date.getDate() + i);

      if (date.getDay() === 0 || date.getDay() === 6) {
        const col = sheet.getColumn(i + 2);
        col.eachCell((cell: any) => {
          if (cell.row > 1) { // 跳过标题行
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFF0F0F0' },
            };
          }
        });
      }
    }
  }

  /**
   * 创建资源表
   */
  private createResourceSheet(workbook: any, resources: Resource[], tasks: Task[]): void {
    const sheet = workbook.addWorksheet(this.t('资源分配'));

    // 设置列
    sheet.columns = [
      { header: this.t('资源ID'), key: 'id', width: 15 },
      { header: this.t('资源名称'), key: 'name', width: 20 },
      { header: this.t('类型'), key: 'type', width: 15 },
      { header: this.t('单位'), key: 'unit', width: 10 },
      { header: this.t('成本/小时'), key: 'costPerHour', width: 15 },
      { header: this.t('最大容量'), key: 'capacity', width: 15 },
      { header: this.t('分配任务'), key: 'tasks', width: 40 },
      { header: this.t('总工时'), key: 'totalHours', width: 15 },
      { header: this.t('总成本'), key: 'totalCost', width: 15 },
    ];

    // 计算资源使用情况
    const resourceUsage = new Map<string, {
      tasks: string[];
      totalHours: number;
    }>();

    for (const task of tasks) {
      if (!task.resources) continue;

      for (const resourceId of task.resources) {
        if (!resourceUsage.has(resourceId)) {
          resourceUsage.set(resourceId, { tasks: [], totalHours: 0 });
        }

        const usage = resourceUsage.get(resourceId)!;
        usage.tasks.push(task.name);
        usage.totalHours += task.duration * 8; // 假设每天8小时
      }
    }

    // 添加数据
    for (const resource of resources) {
      const usage = resourceUsage.get(resource.id) || { tasks: [], totalHours: 0 };

      sheet.addRow({
        id: resource.id,
        name: resource.name,
        type: this.t(resource.type || '-'),
        unit: resource.unit || this.t('人'),
        costPerHour: resource.costPerHour ? `¥${resource.costPerHour}` : '-',
        capacity: resource.capacity ? `${resource.capacity}%` : '100%',
        tasks: usage.tasks.join(', ') || '-',
        totalHours: `${usage.totalHours} ${this.t('小时')}`,
        totalCost: resource.costPerHour
          ? `¥${(resource.costPerHour * usage.totalHours).toLocaleString()}`
          : '-',
      });
    }

    this.applyTableStyle(sheet);
  }

  /**
   * 创建依赖表
   */
  private createDependencySheet(workbook: any, dependencies: Dependency[], tasks: Task[]): void {
    const sheet = workbook.addWorksheet(this.t('任务依赖'));

    // 创建任务映射
    const taskMap = new Map<string, Task>();
    for (const task of tasks) {
      taskMap.set(task.id, task);
    }

    // 设置列
    sheet.columns = [
      { header: this.t('ID'), key: 'id', width: 15 },
      { header: this.t('前置任务'), key: 'fromTask', width: 25 },
      { header: this.t('后续任务'), key: 'toTask', width: 25 },
      { header: this.t('类型'), key: 'type', width: 10 },
      { header: this.t('延迟'), key: 'lag', width: 10 },
      { header: this.t('关键路径'), key: 'critical', width: 12 },
    ];

    // 添加数据
    for (const dep of dependencies) {
      const fromTask = taskMap.get(dep.from);
      const toTask = taskMap.get(dep.to);

      sheet.addRow({
        id: dep.id,
        fromTask: fromTask ? `${fromTask.id} - ${fromTask.name}` : dep.from,
        toTask: toTask ? `${toTask.id} - ${toTask.name}` : dep.to,
        type: dep.type,
        lag: dep.lag ? `${dep.lag} ${this.t('天')}` : '0',
        critical: dep.isCritical ? this.t('是') : this.t('否'),
      });
    }

    this.applyTableStyle(sheet);
  }

  /**
   * 创建里程碑表
   */
  private createMilestoneSheet(workbook: any, milestones: Milestone[]): void {
    const sheet = workbook.addWorksheet(this.t('里程碑'));

    // 设置列
    sheet.columns = [
      { header: this.t('ID'), key: 'id', width: 15 },
      { header: this.t('名称'), key: 'name', width: 30 },
      { header: this.t('日期'), key: 'date', width: 15 },
      { header: this.t('描述'), key: 'description', width: 40 },
      { header: this.t('类型'), key: 'type', width: 15 },
    ];

    // 添加数据
    for (const milestone of milestones) {
      sheet.addRow({
        id: milestone.id,
        name: milestone.name,
        date: this.formatDate(milestone.date),
        description: milestone.description || '-',
        type: this.t(milestone.type || 'standard'),
      });
    }

    this.applyTableStyle(sheet);
  }

  /**
   * 创建 WBS 表
   */
  private createWBSSheet(workbook: any, tasks: Task[]): void {
    const sheet = workbook.addWorksheet(this.t('WBS 结构'));

    // 设置列
    sheet.columns = [
      { header: this.t('WBS 编码'), key: 'wbs', width: 15 },
      { header: this.t('任务名称'), key: 'name', width: 30 },
      { header: this.t('层级'), key: 'level', width: 10 },
      { header: this.t('工期'), key: 'duration', width: 10 },
      { header: this.t('开始日期'), key: 'startDate', width: 15 },
      { header: this.t('结束日期'), key: 'endDate', width: 15 },
      { header: this.t('负责人'), key: 'responsible', width: 15 },
      { header: this.t('交付物'), key: 'deliverables', width: 30 },
    ];

    // 构建 WBS 结构
    const wbsData = this.buildWBSStructure(tasks);

    // 添加数据
    for (const item of wbsData) {
      const row = sheet.addRow({
        wbs: item.wbs,
        name: item.name,
        level: item.level,
        duration: `${item.duration} ${this.t('天')}`,
        startDate: this.formatDate(item.startDate),
        endDate: this.formatDate(item.endDate),
        responsible: item.responsible || '-',
        deliverables: item.deliverables || '-',
      });

      // 设置缩进
      row.getCell('name').alignment = {
        indent: item.level - 1
      };
    }

    this.applyTableStyle(sheet);
  }

  /**
   * 构建 WBS 结构
   */
  private buildWBSStructure(tasks: Task[]): any[] {
    const result: any[] = [];
    const taskMap = new Map<string, Task>();

    for (const task of tasks) {
      taskMap.set(task.id, task);
    }

    // 递归构建
    const buildWBS = (task: Task, parentWBS: string = '', level: number = 1) => {
      const children = tasks.filter(t => t.parent === task.id);
      const index = result.filter(r => r.level === level).length + 1;
      const wbs = parentWBS ? `${parentWBS}.${index}` : `${index}`;

      result.push({
        wbs,
        name: task.name,
        level,
        duration: task.duration,
        startDate: task.startDate,
        endDate: task.endDate,
        responsible: task.responsible,
        deliverables: task.deliverables,
      });

      // 处理子任务
      for (const child of children) {
        buildWBS(child, wbs, level + 1);
      }
    };

    // 从根任务开始
    const rootTasks = tasks.filter(t => !t.parent);
    for (const root of rootTasks) {
      buildWBS(root);
    }

    return result;
  }

  /**
   * 应用表格样式
   */
  private applyTableStyle(sheet: any): void {
    // 设置标题行样式
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF3498db' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 25;

    // 设置边框
    sheet.eachRow((row: any, rowNumber: number) => {
      row.eachCell((cell: any) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });
    });

    // 冻结标题行
    sheet.views = [
      { state: 'frozen', xSplit: 0, ySplit: 1 }
    ];
  }

  /**
   * 获取任务颜色
   */
  private getTaskColor(task: Task): string {
    if (task.isCritical) return 'FFE74C3C'; // 红色
    if (task.priority === 'high') return 'FFF39C12'; // 橙色
    if (task.progress === 100) return 'FF27AE60'; // 绿色
    return 'FF3498DB'; // 蓝色
  }

  /**
   * 格式化日期
   */
  private formatDate(date: Date, format?: string): string {
    const fmt = format || this.options.dateFormat;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return fmt
      .replace('YYYY', String(year))
      .replace('MM', month)
      .replace('DD', day);
  }

  /**
   * 翻译
   */
  private t(key: string): string {
    if (this.options.language === 'en') {
      const translations: Record<string, string> = {
        '任务列表': 'Task List',
        '甘特图': 'Gantt Chart',
        '资源分配': 'Resource Allocation',
        '任务依赖': 'Task Dependencies',
        '里程碑': 'Milestones',
        'WBS 结构': 'WBS Structure',
        // ... 更多翻译
      };
      return translations[key] || key;
    }
    return key;
  }
}



