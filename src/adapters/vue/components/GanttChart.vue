<template>
  <div ref="containerRef" class="ldesign-gantt-chart"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue';
import { GanttChart } from '../../../core/gantt-chart';
import type { GanttConfig, Task, Dependency } from '../../../types';

interface Props {
  config: GanttConfig;
  modelValue?: Task[];
}

interface Emits {
  (e: 'update:modelValue', tasks: Task[]): void;
  (e: 'task-click', task: Task): void;
  (e: 'task-update', task: Task, changes: Partial<Task>): void;
  (e: 'task-create', task: Task): void;
  (e: 'task-delete', taskId: string): void;
  (e: 'dependency-create', dep: Dependency): void;
  (e: 'dependency-delete', depId: string): void;
  (e: 'render-complete'): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const containerRef = ref<HTMLElement>();
let ganttInstance: GanttChart | null = null;

onMounted(() => {
  if (!containerRef.value) return;

  // 创建甘特图实例
  ganttInstance = new GanttChart(containerRef.value, {
    ...props.config,
    // 绑定回调
    onTaskClick: (task) => emit('task-click', task),
    onTaskUpdate: (task, changes) => {
      emit('task-update', task, changes);
      emit('update:modelValue', ganttInstance!.getTasks());
    },
    onTaskCreate: (task) => {
      emit('task-create', task);
      emit('update:modelValue', ganttInstance!.getTasks());
    },
    onTaskDelete: (taskId) => {
      emit('task-delete', taskId);
      emit('update:modelValue', ganttInstance!.getTasks());
    },
    onDependencyCreate: (dep) => emit('dependency-create', dep),
    onDependencyDelete: (depId) => emit('dependency-delete', depId),
    onRenderComplete: () => emit('render-complete'),
  });
});

// 监听配置变化
watch(() => props.config, (newConfig) => {
  if (ganttInstance) {
    ganttInstance.updateConfig(newConfig);
  }
}, { deep: true });

// 监听 modelValue 变化
watch(() => props.modelValue, (newTasks) => {
  if (ganttInstance && newTasks) {
    ganttInstance.updateConfig({ tasks: newTasks });
  }
}, { deep: true });

onUnmounted(() => {
  if (ganttInstance) {
    ganttInstance.destroy();
    ganttInstance = null;
  }
});

// 暴露方法给父组件
defineExpose({
  getInstance: () => ganttInstance,
  getTasks: () => ganttInstance?.getTasks(),
  addTask: (task: any) => ganttInstance?.addTask(task),
  updateTask: (id: string, updates: any) => ganttInstance?.updateTask(id, updates),
  removeTask: (id: string) => ganttInstance?.removeTask(id),
  addDependency: (dep: any) => ganttInstance?.addDependency(dep),
  removeDependency: (id: string) => ganttInstance?.removeDependency(id),
  getCriticalPath: () => ganttInstance?.getCriticalPath(),
  zoomIn: () => ganttInstance?.zoomIn(),
  zoomOut: () => ganttInstance?.zoomOut(),
  exportToPNG: () => ganttInstance?.exportToPNG(),
  exportToPDF: () => ganttInstance?.exportToPDF(),
  exportToExcel: () => ganttInstance?.exportToExcel(),
  render: () => ganttInstance?.render(),
});
</script>

<style scoped>
.ldesign-gantt-chart {
  width: 100%;
  height: 100%;
  overflow: auto;
  position: relative;
}
</style>
