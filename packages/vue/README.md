# @ldesign/gantt-vue

企业级甘特图 Vue 3 组件。

## 安装

```bash
npm install @ldesign/gantt-vue vue
```

## 使用

### 组件方式

```vue
<template>
  <GanttChart
    ref="gantt"
    v-model:tasks="tasks"
    :dependencies="dependencies"
    :config="config"
    height="600px"
    @task-update="handleTaskUpdate"
  >
    <template #toolbar="{ gantt }">
      <button @click="gantt.zoomIn()">放大</button>
      <button @click="gantt.exportToExcel()">导出</button>
    </template>
  </GanttChart>
</template>

<script setup>
import { ref } from 'vue';
import { GanttChart } from '@ldesign/gantt-vue';

const tasks = ref([
  {
    id: '1',
    name: '任务1',
    startDate: new Date(),
    endDate: new Date(),
    progress: 50,
    duration: 5,
  },
]);

const config = {
  enableVirtualScroll: true,
  enableCriticalPath: true,
};

function handleTaskUpdate(task, changes) {
  console.log('Task updated:', task, changes);
}
</script>
```

### Composable 方式

```vue
<template>
  <div ref="containerRef" style="height: 600px"></div>
</template>

<script setup>
import { useGantt } from '@ldesign/gantt-vue';

const {
  containerRef,
  tasks,
  stats,
  addTask,
  calculateCriticalPath,
  exportToExcel,
} = useGantt({
  tasks: initialTasks,
  config: {
    enableVirtualScroll: true,
  },
});
</script>
```

## 文档

完整文档请查看主仓库: [@ldesign/gantt](../../README.md)

## License

MIT © 2025 LDesign

