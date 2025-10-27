import '@ldesign/gantt-lit';
import type { LDesignGantt, Task, Dependency } from '@ldesign/gantt-lit';

// 示例数据
const tasks: Task[] = [
  {
    id: '1',
    name: '项目启动',
    startDate: new Date('2025-01-01'),
    endDate: new Date('2025-01-07'),
    progress: 100,
    duration: 5,
    priority: 'high',
    status: 'completed',
  },
  {
    id: '2',
    name: '需求分析',
    startDate: new Date('2025-01-08'),
    endDate: new Date('2025-01-21'),
    progress: 80,
    duration: 10,
    priority: 'high',
  },
  {
    id: '3',
    name: '系统设计',
    startDate: new Date('2025-01-22'),
    endDate: new Date('2025-02-04'),
    progress: 60,
    duration: 10,
    priority: 'medium',
  },
  {
    id: '4',
    name: '开发阶段',
    startDate: new Date('2025-02-05'),
    endDate: new Date('2025-03-31'),
    progress: 30,
    duration: 40,
    priority: 'high',
  },
  {
    id: '5',
    name: '测试阶段',
    startDate: new Date('2025-03-16'),
    endDate: new Date('2025-04-15'),
    progress: 0,
    duration: 25,
    priority: 'high',
  },
];

const dependencies: Dependency[] = [
  { id: 'd1', from: '1', to: '2', type: 'FS' },
  { id: 'd2', from: '2', to: '3', type: 'FS' },
  { id: 'd3', from: '3', to: '4', type: 'FS' },
  { id: 'd4', from: '4', to: '5', type: 'FS' },
];

// 初始化甘特图
window.addEventListener('DOMContentLoaded', () => {
  const gantt = document.getElementById('gantt') as LDesignGantt;

  if (gantt) {
    gantt.tasks = tasks;
    gantt.dependencies = dependencies;

    // 事件监听
    gantt.addEventListener('task-click', ((e: CustomEvent) => {
      console.log('Task clicked:', e.detail);
    }) as EventListener);

    gantt.addEventListener('task-update', ((e: CustomEvent) => {
      console.log('Task updated:', e.detail);
    }) as EventListener);
  }

  // 工具栏按钮
  document.getElementById('addTask')?.addEventListener('click', () => {
    if (gantt) {
      const newTask: Task = {
        id: `task-${Date.now()}`,
        name: '新任务',
        startDate: new Date(),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        progress: 0,
        duration: 5,
      };
      gantt.tasks = [...gantt.tasks, newTask];
    }
  });

  document.getElementById('zoomIn')?.addEventListener('click', () => {
    gantt?.zoomIn();
  });

  document.getElementById('zoomOut')?.addEventListener('click', () => {
    gantt?.zoomOut();
  });

  document.getElementById('criticalPath')?.addEventListener('click', () => {
    const result = gantt?.getCriticalPath();
    if (result) {
      alert(`关键路径包含 ${result.criticalTasks.length} 个任务，项目总工期 ${result.projectDuration} 天`);
    }
  });

  document.getElementById('exportExcel')?.addEventListener('click', async () => {
    const blob = await gantt?.exportToExcel();
    if (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'gantt.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    }
  });
});

