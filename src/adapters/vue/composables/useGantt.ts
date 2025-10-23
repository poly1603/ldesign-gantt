/**
 * useGantt Composable
 */

import { ref, shallowRef, onMounted, onUnmounted, unref, readonly } from 'vue';
import type { Ref } from 'vue';
import { GanttChart } from '../../../core/gantt-chart';
import type { GanttConfig, Task, Dependency, CPMResult } from '../../../types';

export interface UseGanttOptions {
  /** 配置对象或响应式引用 */
  config: GanttConfig | Ref<GanttConfig>;

  /** 是否自动初始化 */
  autoInit?: boolean;
}

export interface UseGanttReturn {
  /** 容器引用 */
  containerRef: Ref<HTMLElement | undefined>;

  /** 甘特图实例 */
  instance: Readonly<Ref<GanttChart | undefined>>;

  /** 任务列表 */
  tasks: Readonly<Ref<Task[]>>;

  /** 关键路径 */
  criticalPath: Readonly<Ref<Task[]>>;

  /** 是否已初始化 */
  isReady: Readonly<Ref<boolean>>;

  // 方法
  init: () => void;
  destroy: () => void;
  addTask: (task: any) => Task | undefined;
  updateTask: (id: string, updates: any) => Task | null | undefined;
  removeTask: (id: string) => boolean | undefined;
  addDependency: (dep: any) => Dependency | undefined;
  removeDependency: (id: string) => boolean | undefined;
  calculateCriticalPath: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  exportToPNG: () => Promise<Blob | undefined>;
  exportToPDF: () => Promise<Blob | undefined>;
  exportToExcel: () => Blob | undefined;
  render: () => void;
}

export function useGantt(options: UseGanttOptions): UseGanttReturn {
  const containerRef = ref<HTMLElement>();
  const instance = shallowRef<GanttChart>();
  const tasks = ref<Task[]>([]);
  const criticalPath = ref<Task[]>([]);
  const isReady = ref(false);

  const init = () => {
    if (!containerRef.value) {
      console.warn('容器元素尚未挂载');
      return;
    }

    if (instance.value) {
      console.warn('甘特图已初始化');
      return;
    }

    const config = unref(options.config);
    instance.value = new GanttChart(containerRef.value, {
      ...config,
      onTaskUpdate: (task) => {
        tasks.value = instance.value?.getTasks() || [];
        config.onTaskUpdate?.(task, {});
      },
      onTaskCreate: (task) => {
        tasks.value = instance.value?.getTasks() || [];
        config.onTaskCreate?.(task);
      },
      onTaskDelete: (taskId) => {
        tasks.value = instance.value?.getTasks() || [];
        config.onTaskDelete?.(taskId);
      },
      onRenderComplete: () => {
        isReady.value = true;
        config.onRenderComplete?.();
      },
    });

    tasks.value = instance.value.getTasks();
  };

  const destroy = () => {
    if (instance.value) {
      instance.value.destroy();
      instance.value = undefined;
      isReady.value = false;
    }
  };

  const addTask = (taskData: any) => {
    if (!instance.value) return;
    const task = instance.value.addTask(taskData);
    tasks.value = instance.value.getTasks();
    return task;
  };

  const updateTask = (id: string, updates: any) => {
    if (!instance.value) return;
    const task = instance.value.updateTask(id, updates);
    tasks.value = instance.value.getTasks();
    return task;
  };

  const removeTask = (id: string) => {
    if (!instance.value) return;
    const success = instance.value.removeTask(id);
    tasks.value = instance.value.getTasks();
    return success;
  };

  const addDependency = (dep: any) => {
    return instance.value?.addDependency(dep);
  };

  const removeDependency = (id: string) => {
    return instance.value?.removeDependency(id);
  };

  const calculateCriticalPath = () => {
    if (!instance.value) return;
    const result = instance.value.getCriticalPath();
    if (result) {
      criticalPath.value = result.criticalTasks;
    }
  };

  const zoomIn = () => instance.value?.zoomIn();
  const zoomOut = () => instance.value?.zoomOut();

  const exportToPNG = async () => instance.value?.exportToPNG();
  const exportToPDF = async () => instance.value?.exportToPDF();
  const exportToExcel = () => instance.value?.exportToExcel();

  const render = () => instance.value?.render();

  if (options.autoInit !== false) {
    onMounted(init);
  }

  onUnmounted(destroy);

  return {
    containerRef,
    instance: readonly(instance),
    tasks: readonly(tasks),
    criticalPath: readonly(criticalPath),
    isReady: readonly(isReady),
    init,
    destroy,
    addTask,
    updateTask,
    removeTask,
    addDependency,
    removeDependency,
    calculateCriticalPath,
    zoomIn,
    zoomOut,
    exportToPNG,
    exportToPDF,
    exportToExcel,
    render,
  };
}

