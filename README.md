# @ldesign/gantt

<div align="center">

**企业级甘特图组件** - 支持任务依赖、关键路径、资源管理、虚拟滚动

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](./CHANGELOG.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3+-blue.svg)](./tsconfig.json)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)

[English](./README.md) | [中文文档](./README_ZH.md)

</div>

---

## ✨ 特性

- ✅ **完整的任务管理** - CRUD、层级结构、进度跟踪
- ✅ **4 种依赖类型** - FS/SS/FF/SF，满足复杂项目需求
- ✅ **CPM 关键路径算法** - 自动计算关键路径和浮动时间
- ✅ **资源管理** - 资源分配、冲突检测、负载分析
- ✅ **里程碑管理** - 关键节点可视化
- ✅ **基线对比** - 计划 vs 实际进度对比
- ✅ **虚拟滚动** - 支持数千任务流畅渲染
- ✅ **拖拽交互** - 任务拖拽、调整大小
- ✅ **多格式导出** - PNG/PDF/Excel 一键导出
- ✅ **Vue 3 组件** - 原生 Vue 3 支持
- ✅ **TypeScript** - 完整的类型定义
- ✅ **< 60KB** - gzipped 体积

## 📦 安装

```bash
npm install @ldesign/gantt date-fns
```

或使用 yarn/pnpm:

```bash
yarn add @ldesign/gantt date-fns
pnpm add @ldesign/gantt date-fns
```

## 🚀 快速开始

### 原生 JavaScript

```typescript
import { createGantt } from '@ldesign/gantt';

const gantt = createGantt('#gantt-container', {
  tasks: [
    {
      id: '1',
      name: '需求分析',
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-01-10'),
      progress: 100,
      duration: 7,
    },
    {
      id: '2',
      name: '设计阶段',
      startDate: new Date('2025-01-11'),
      endDate: new Date('2025-01-20'),
      progress: 80,
      duration: 7,
    },
    {
      id: '3',
      name: '开发阶段',
      startDate: new Date('2025-01-21'),
      endDate: new Date('2025-02-28'),
      progress: 30,
      duration: 27,
    },
  ],
  dependencies: [
    { id: 'd1', from: '1', to: '2', type: 'FS' },
    { id: 'd2', from: '2', to: '3', type: 'FS' },
  ],
  milestones: [
    { id: 'm1', name: 'Beta 版本', date: new Date('2025-02-15') },
  ],
  enableCriticalPath: true,
  enableDrag: true,
});

// 导出 PNG
const pngBlob = await gantt.exportToPNG();
```

### Vue 3

```vue
<template>
  <div class="app">
    <div class="toolbar">
      <button @click="zoomIn">放大</button>
      <button @click="zoomOut">缩小</button>
      <button @click="exportPNG">导出 PNG</button>
      <button @click="showCriticalPath">显示关键路径</button>
    </div>
    
    <GanttChart
      ref="ganttRef"
      v-model="tasks"
      :config="config"
      @task-click="handleTaskClick"
      @task-update="handleTaskUpdate"
    />
    
    <div v-if="criticalPathVisible" class="critical-path">
      <h3>关键路径：</h3>
      <ul>
        <li v-for="task in criticalPath" :key="task.id">
          {{ task.name }} ({{ task.duration }}天)
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { GanttChart } from '@ldesign/gantt/vue';
import type { GanttConfig, Task } from '@ldesign/gantt';

const ganttRef = ref();
const tasks = ref<Task[]>([
  {
    id: '1',
    name: '需求分析',
    startDate: new Date('2025-01-01'),
    endDate: new Date('2025-01-10'),
    progress: 100,
    duration: 7,
  },
  // ... 更多任务
]);

const config = ref<GanttConfig>({
  tasks: tasks.value,
  dependencies: [
    { id: 'd1', from: '1', to: '2', type: 'FS' },
  ],
  enableCriticalPath: true,
  enableDrag: true,
  timeScale: 'day',
});

const criticalPath = ref<Task[]>([]);
const criticalPathVisible = ref(false);

const zoomIn = () => ganttRef.value?.zoomIn();
const zoomOut = () => ganttRef.value?.zoomOut();

const exportPNG = async () => {
  const blob = await ganttRef.value?.exportToPNG();
  if (blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gantt.png';
    a.click();
  }
};

const showCriticalPath = () => {
  const result = ganttRef.value?.getCriticalPath();
  if (result) {
    criticalPath.value = result.criticalTasks;
    criticalPathVisible.value = true;
  }
};

const handleTaskClick = (task: Task) => {
  console.log('任务点击:', task);
};

const handleTaskUpdate = (task: Task, changes: Partial<Task>) => {
  console.log('任务更新:', task, changes);
};
</script>
```

### 使用 Composable

```vue
<template>
  <div ref="containerRef" style="width: 100%; height: 600px;"></div>
</template>

<script setup lang="ts">
import { useGantt } from '@ldesign/gantt/vue';

const {
  containerRef,
  tasks,
  criticalPath,
  isReady,
  addTask,
  updateTask,
  removeTask,
  calculateCriticalPath,
  zoomIn,
  zoomOut,
  exportToPNG,
} = useGantt({
  config: {
    tasks: [
      // ... 任务列表
    ],
    enableCriticalPath: true,
  },
});

// 添加新任务
const handleAddTask = () => {
  addTask({
    name: '新任务',
    startDate: new Date(),
    endDate: new Date(),
    progress: 0,
    duration: 5,
  });
};

// 计算关键路径
const handleCalculateCriticalPath = () => {
  calculateCriticalPath();
  console.log('关键路径:', criticalPath.value);
};
</script>
```

## 📖 API 文档

### GanttConfig

```typescript
interface GanttConfig {
  // 数据
  tasks: Task[];
  dependencies?: Dependency[];
  milestones?: Milestone[];
  resources?: Resource[];
  
  // 时间轴配置
  timeScale?: 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';
  startDate?: Date;
  endDate?: Date;
  workingDays?: number[]; // [1,2,3,4,5] = 周一到周五
  holidays?: Date[];
  
  // 渲染配置
  renderType?: 'svg' | 'canvas' | 'hybrid';
  height?: number;
  rowHeight?: number;
  columnWidth?: number;
  
  // 功能开关
  enableDrag?: boolean;
  enableResize?: boolean;
  enableCriticalPath?: boolean;
  enableVirtualScroll?: boolean;
  
  // 回调
  onTaskClick?: (task: Task) => void;
  onTaskUpdate?: (task: Task, changes: Partial<Task>) => void;
  onDependencyCreate?: (dep: Dependency) => void;
}
```

### Task

```typescript
interface Task {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
  progress: number; // 0-100
  duration: number; // 工作日
  parent?: string;
  children?: string[];
  resources?: string[];
  priority?: 'low' | 'medium' | 'high' | 'critical';
  status?: 'todo' | 'in-progress' | 'completed' | 'blocked';
}
```

### Dependency

```typescript
interface Dependency {
  id: string;
  from: string; // 前置任务 ID
  to: string;   // 后续任务 ID
  type: 'FS' | 'SS' | 'FF' | 'SF';
  lag?: number; // 延迟天数
}
```

## 🎯 核心功能

### 1. CPM 关键路径

自动计算项目关键路径，识别影响工期的关键任务：

```typescript
const result = gantt.getCriticalPath();
console.log('关键任务:', result.criticalTasks);
console.log('项目工期:', result.projectDuration, '天');
```

### 2. 资源管理

分配资源并检测冲突：

```typescript
const resourceManager = new ResourceManager(resources, tasks);
resourceManager.allocateResource('task-1', 'resource-1', 100);

const conflicts = resourceManager.checkConflicts('task-1', 'resource-1');
const load = resourceManager.getResourceLoad('resource-1');
```

### 3. 任务依赖

支持 4 种依赖类型：

- **FS (Finish-to-Start)**: 前置任务完成后，后续任务才能开始
- **SS (Start-to-Start)**: 前置任务开始后，后续任务才能开始
- **FF (Finish-to-Finish)**: 前置任务完成后，后续任务才能完成
- **SF (Start-to-Finish)**: 前置任务开始后，后续任务才能完成

### 4. 导出功能

```typescript
// PNG
const pngBlob = await gantt.exportToPNG();

// PDF
const pdfBlob = await gantt.exportToPDF();

// Excel
const excelBlob = gantt.exportToExcel();
```

## 🎨 主题定制

```typescript
const gantt = createGantt('#gantt', {
  tasks,
  theme: 'dark', // 或 'light'
  colors: {
    primary: '#3498db',
    success: '#27ae60',
    warning: '#f39c12',
    danger: '#e74c3c',
    critical: '#e74c3c',
    background: '#ffffff',
    grid: '#e0e0e0',
    today: '#ff0000',
  },
});
```

## 📊 性能优化

### 虚拟滚动

处理大量任务时启用虚拟滚动：

```typescript
const gantt = createGantt('#gantt', {
  tasks: largeTaskArray, // 数千个任务
  enableVirtualScroll: true, // 只渲染可见任务
});
```

### 混合渲染

自动根据任务数量切换 SVG/Canvas：

```typescript
const gantt = createGantt('#gantt', {
  tasks,
  renderType: 'hybrid', // < 100 任务用 SVG，>= 100 用 Canvas
});
```

## 🤝 贡献

欢迎贡献代码、报告问题或提出建议！

## 📄 许可证

MIT License © 2025 ldesign

## 🔗 相关链接

- [在线演示](https://ldesign.github.io/gantt)
- [GitHub](https://github.com/ldesign/gantt)
- [问题反馈](https://github.com/ldesign/gantt/issues)

---

**Made with ❤️ by ldesign Team**
