/**
 * 性能测试工具
 */

import { createGantt, type GanttChart } from '../core/gantt-chart';
import type { Task, Dependency } from '../types';

export interface PerformanceTestOptions {
  taskCount: number;
  dependencyRatio?: number; // 依赖数量与任务数量的比例
  maxTaskDuration?: number;
  maxChildrenPerTask?: number;
  enableVirtualScroll?: boolean;
  renderType?: 'svg' | 'canvas' | 'hybrid';
}

export interface PerformanceTestResult {
  taskCount: number;
  dependencyCount: number;
  initTime: number;
  renderTime: number;
  scrollTime: number;
  updateTime: number;
  memoryUsage: number;
  fps: number;
  summary: string;
}

export class PerformanceTest {
  private container: HTMLElement;
  private gantt?: GanttChart;

  constructor(container: HTMLElement | string) {
    this.container = typeof container === 'string'
      ? document.querySelector(container) as HTMLElement
      : container;

    if (!this.container) {
      throw new Error('Container element not found');
    }
  }

  /**
   * 运行性能测试
   */
  async run(options: PerformanceTestOptions): Promise<PerformanceTestResult> {
    console.log(`🚀 开始性能测试 - ${options.taskCount} 个任务`);

    // 生成测试数据
    console.log('📊 生成测试数据...');
    const startDataGen = performance.now();
    const { tasks, dependencies } = this.generateTestData(options);
    const dataGenTime = performance.now() - startDataGen;
    console.log(`✅ 数据生成完成: ${dataGenTime.toFixed(2)}ms`);

    // 测试初始化时间
    console.log('🔧 初始化甘特图...');
    const startInit = performance.now();

    this.gantt = createGantt(this.container, {
      tasks,
      dependencies,
      enableVirtualScroll: options.enableVirtualScroll,
      renderType: options.renderType || 'hybrid',
      enableCriticalPath: true,
      enableDrag: true,
      enableResize: true,
    });

    const initTime = performance.now() - startInit;
    console.log(`✅ 初始化完成: ${initTime.toFixed(2)}ms`);

    // 等待渲染完成
    await this.waitForRender();

    // 测试渲染时间
    console.log('🎨 测试渲染性能...');
    const renderTime = await this.testRenderPerformance();
    console.log(`✅ 渲染测试完成: ${renderTime.toFixed(2)}ms`);

    // 测试滚动性能
    console.log('📜 测试滚动性能...');
    const scrollTime = await this.testScrollPerformance();
    console.log(`✅ 滚动测试完成: ${scrollTime.toFixed(2)}ms`);

    // 测试更新性能
    console.log('🔄 测试更新性能...');
    const updateTime = await this.testUpdatePerformance();
    console.log(`✅ 更新测试完成: ${updateTime.toFixed(2)}ms`);

    // 测试内存使用
    const memoryUsage = this.getMemoryUsage();
    console.log(`💾 内存使用: ${memoryUsage.toFixed(2)}MB`);

    // 测试帧率
    const fps = await this.testFrameRate();
    console.log(`🎯 平均帧率: ${fps.toFixed(2)}fps`);

    // 清理
    this.cleanup();

    // 返回结果
    const result: PerformanceTestResult = {
      taskCount: options.taskCount,
      dependencyCount: dependencies.length,
      initTime,
      renderTime,
      scrollTime,
      updateTime,
      memoryUsage,
      fps,
      summary: this.generateSummary({
        taskCount: options.taskCount,
        dependencyCount: dependencies.length,
        initTime,
        renderTime,
        scrollTime,
        updateTime,
        memoryUsage,
        fps,
      }),
    };

    console.log('\n📈 性能测试完成！');
    console.log(result.summary);

    return result;
  }

  /**
   * 生成测试数据
   */
  private generateTestData(options: PerformanceTestOptions): {
    tasks: Task[];
    dependencies: Dependency[];
  } {
    const tasks: Task[] = [];
    const dependencies: Dependency[] = [];
    const startDate = new Date();

    // 生成任务
    for (let i = 0; i < options.taskCount; i++) {
      const duration = Math.floor(Math.random() * (options.maxTaskDuration || 30)) + 1;
      const taskStartDate = new Date(startDate);
      taskStartDate.setDate(taskStartDate.getDate() + Math.floor(i / 10) * 7);

      const task: Task = {
        id: `task-${i}`,
        name: `Task ${i + 1}`,
        startDate: taskStartDate,
        endDate: new Date(taskStartDate.getTime() + duration * 24 * 60 * 60 * 1000),
        progress: Math.floor(Math.random() * 101),
        duration,
        priority: ['low', 'medium', 'high', 'critical'][Math.floor(Math.random() * 4)] as any,
        status: ['todo', 'in-progress', 'completed'][Math.floor(Math.random() * 3)] as any,
      };

      // 添加层级结构
      if (i > 0 && Math.random() < 0.3) {
        const parentIndex = Math.floor(Math.random() * Math.min(i, 10));
        task.parent = `task-${parentIndex}`;
      }

      // 添加资源
      if (Math.random() < 0.7) {
        task.resources = [`resource-${Math.floor(Math.random() * 10)}`];
      }

      tasks.push(task);
    }

    // 生成依赖
    const dependencyCount = Math.floor(options.taskCount * (options.dependencyRatio || 0.3));
    for (let i = 0; i < dependencyCount; i++) {
      const fromIndex = Math.floor(Math.random() * (options.taskCount - 1));
      const toIndex = fromIndex + 1 + Math.floor(Math.random() * Math.min(10, options.taskCount - fromIndex - 1));

      dependencies.push({
        id: `dep-${i}`,
        from: `task-${fromIndex}`,
        to: `task-${toIndex}`,
        type: 'FS',
      });
    }

    return { tasks, dependencies };
  }

  /**
   * 等待渲染完成
   */
  private waitForRender(): Promise<void> {
    return new Promise(resolve => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          resolve();
        });
      });
    });
  }

  /**
   * 测试渲染性能
   */
  private async testRenderPerformance(): Promise<number> {
    const startTime = performance.now();

    // 强制重新渲染
    this.gantt?.render();

    await this.waitForRender();

    return performance.now() - startTime;
  }

  /**
   * 测试滚动性能
   */
  private async testScrollPerformance(): Promise<number> {
    const scrollContainer = this.container.querySelector('.gantt-scroll-container') as HTMLElement;
    if (!scrollContainer) return 0;

    const startTime = performance.now();
    const scrollSteps = 10;
    const scrollDistance = scrollContainer.scrollHeight / scrollSteps;

    for (let i = 0; i < scrollSteps; i++) {
      scrollContainer.scrollTop = i * scrollDistance;
      await this.waitForRender();
    }

    // 滚动回顶部
    scrollContainer.scrollTop = 0;
    await this.waitForRender();

    return performance.now() - startTime;
  }

  /**
   * 测试更新性能
   */
  private async testUpdatePerformance(): Promise<number> {
    if (!this.gantt) return 0;

    const tasks = this.gantt.getTasks();
    const updateCount = Math.min(100, tasks.length);
    const startTime = performance.now();

    // 批量更新任务
    for (let i = 0; i < updateCount; i++) {
      const task = tasks[i];
      this.gantt.updateTask(task.id, {
        progress: Math.floor(Math.random() * 101),
      });
    }

    await this.waitForRender();

    return performance.now() - startTime;
  }

  /**
   * 获取内存使用情况
   */
  private getMemoryUsage(): number {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      return memory.usedJSHeapSize / 1024 / 1024;
    }
    return 0;
  }

  /**
   * 测试帧率
   */
  private async testFrameRate(): Promise<number> {
    return new Promise(resolve => {
      let frameCount = 0;
      let lastTime = performance.now();
      const duration = 3000; // 测试3秒
      const frames: number[] = [];

      const measureFrame = () => {
        const currentTime = performance.now();
        const deltaTime = currentTime - lastTime;

        if (deltaTime > 0) {
          const fps = 1000 / deltaTime;
          frames.push(fps);
        }

        frameCount++;
        lastTime = currentTime;

        if (currentTime - frames[0] < duration) {
          requestAnimationFrame(measureFrame);
        } else {
          // 计算平均帧率
          const avgFps = frames.reduce((a, b) => a + b, 0) / frames.length;
          resolve(avgFps);
        }
      };

      requestAnimationFrame(measureFrame);
    });
  }

  /**
   * 生成测试摘要
   */
  private generateSummary(result: Omit<PerformanceTestResult, 'summary'>): string {
    const lines: string[] = [
      `性能测试报告`,
      `${'='.repeat(50)}`,
      `任务数量: ${result.taskCount}`,
      `依赖数量: ${result.dependencyCount}`,
      ``,
      `性能指标:`,
      `- 初始化时间: ${result.initTime.toFixed(2)}ms`,
      `- 渲染时间: ${result.renderTime.toFixed(2)}ms`,
      `- 滚动测试: ${result.scrollTime.toFixed(2)}ms`,
      `- 更新测试: ${result.updateTime.toFixed(2)}ms`,
      `- 内存使用: ${result.memoryUsage.toFixed(2)}MB`,
      `- 平均帧率: ${result.fps.toFixed(2)}fps`,
      ``,
      `性能评级: ${this.getPerformanceRating(result)}`,
    ];

    return lines.join('\n');
  }

  /**
   * 获取性能评级
   */
  private getPerformanceRating(result: Omit<PerformanceTestResult, 'summary'>): string {
    const totalTime = result.initTime + result.renderTime;
    const timePerTask = totalTime / result.taskCount;

    if (timePerTask < 0.5 && result.fps > 50) {
      return '🚀 优秀 (可处理大型项目)';
    } else if (timePerTask < 1 && result.fps > 30) {
      return '✅ 良好 (适合中型项目)';
    } else if (timePerTask < 2 && result.fps > 20) {
      return '⚠️ 一般 (适合小型项目)';
    } else {
      return '❌ 需要优化';
    }
  }

  /**
   * 清理资源
   */
  private cleanup(): void {
    if (this.gantt) {
      this.gantt.destroy();
      this.gantt = undefined;
    }

    this.container.innerHTML = '';
  }

  /**
   * 运行基准测试套件
   */
  static async runBenchmarkSuite(container: HTMLElement | string): Promise<void> {
    const tester = new PerformanceTest(container);
    const testCases: PerformanceTestOptions[] = [
      { taskCount: 100, enableVirtualScroll: false, renderType: 'svg' },
      { taskCount: 100, enableVirtualScroll: true, renderType: 'svg' },
      { taskCount: 500, enableVirtualScroll: false, renderType: 'hybrid' },
      { taskCount: 500, enableVirtualScroll: true, renderType: 'hybrid' },
      { taskCount: 1000, enableVirtualScroll: true, renderType: 'hybrid' },
      { taskCount: 5000, enableVirtualScroll: true, renderType: 'canvas' },
    ];

    console.log('🏁 开始基准测试套件\n');

    const results: PerformanceTestResult[] = [];

    for (const testCase of testCases) {
      console.log(`\n${'='.repeat(60)}`);
      console.log(`测试配置: ${JSON.stringify(testCase)}`);
      console.log(`${'='.repeat(60)}\n`);

      const result = await tester.run(testCase);
      results.push(result);

      // 等待一下，让内存回收
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    // 生成对比报告
    console.log('\n\n📊 基准测试对比报告');
    console.log('='.repeat(80));
    console.log('任务数 | 虚拟滚动 | 渲染器 | 初始化 | 渲染 | 滚动 | 更新 | 内存 | FPS');
    console.log('-'.repeat(80));

    for (const result of results) {
      console.log(
        `${result.taskCount.toString().padEnd(6)} | ` +
        `${(testCases.find(tc => tc.taskCount === result.taskCount)?.enableVirtualScroll ? '✓' : '✗').padEnd(8)} | ` +
        `${(testCases.find(tc => tc.taskCount === result.taskCount)?.renderType || 'hybrid').padEnd(6)} | ` +
        `${result.initTime.toFixed(0).padEnd(7)} | ` +
        `${result.renderTime.toFixed(0).padEnd(4)} | ` +
        `${result.scrollTime.toFixed(0).padEnd(4)} | ` +
        `${result.updateTime.toFixed(0).padEnd(4)} | ` +
        `${result.memoryUsage.toFixed(0).padEnd(4)} | ` +
        `${result.fps.toFixed(0)}`
      );
    }
  }
}

