<template>
  <div class="app">
    <h1>@ldesign/gantt Vue Demo</h1>
    
    <div class="toolbar">
      <button @click="addTask">➕ 添加任务</button>
      <button @click="ganttRef?.zoomIn()">🔍+ 放大</button>
      <button @click="ganttRef?.zoomOut()">🔍- 缩小</button>
      <button @click="showCriticalPath">🔥 关键路径</button>
      <button @click="exportExcel">📊 导出Excel</button>
    </div>

    <GanttChart
      ref="ganttRef"
      :tasks="tasks"
      :dependencies="dependencies"
      :config="config"
      height="600px"
      @task-click="handleTaskClick"
      @task-update="handleTaskUpdate"
    >
      <template #statusbar="{ stats }">
        <div class="stats">
          <span>总任务: {{ stats.totalTasks }}</span>
          <span>已完成: {{ stats.completedTasks }}</span>
          <span>进行中: {{ stats.inProgressTasks }}</span>
          <span>总体进度: {{ stats.overallProgress }}%</span>
        </div>
      </template>
    </GanttChart>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { GanttChart, type Task, type Dependency, type GanttConfig } from '@ldesign/gantt-vue';

const ganttRef = ref();

const tasks = ref<Task[]>([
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
]);

const dependencies = ref<Dependency[]>([
  { id: 'd1', from: '1', to: '2', type: 'FS' },
  { id: 'd2', from: '2', to: '3', type: 'FS' },
  { id: 'd3', from: '3', to: '4', type: 'FS' },
  { id: 'd4', from: '4', to: '5', type: 'FS' },
]);

const config: GanttConfig = {
  enableVirtualScroll: true,
  enableCriticalPath: true,
  enableDrag: true,
  enableResize: true,
  timeScale: 'week',
};

function addTask() {
  const newTask: Task = {
    id: `task-${Date.now()}`,
    name: '新任务',
    startDate: new Date(),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    progress: 0,
    duration: 5,
  };
  tasks.value.push(newTask);
}

function showCriticalPath() {
  const result = ganttRef.value?.getCriticalPath();
  if (result) {
    alert(`关键路径包含 ${result.criticalTasks.length} 个任务，项目总工期 ${result.projectDuration} 天`);
  }
}

async function exportExcel() {
  const blob = await ganttRef.value?.exportToExcel();
  if (blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gantt.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  }
}

function handleTaskClick(task: Task) {
  console.log('Task clicked:', task);
}

function handleTaskUpdate(task: Task, changes: Partial<Task>) {
  console.log('Task updated:', task, changes);
}
</script>

<style scoped>
.app {
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
}

h1 {
  margin-bottom: 20px;
  color: #333;
}

.toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

button {
  padding: 8px 16px;
  background: #007aff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

button:hover {
  background: #0051d5;
}

.stats {
  display: flex;
  gap: 20px;
  font-size: 14px;
  color: #666;
}

.stats span {
  padding: 4px 8px;
  background: #f5f5f5;
  border-radius: 4px;
}
</style>

