/**
 * Vue Composable for Gantt Chart
 */

import { ref, reactive, computed, watch, onMounted, onUnmounted, type Ref } from 'vue';
import { createGantt, type GanttChart } from '@ldesign/gantt-core';
import type {
  Task,
  Dependency,
  GanttConfig,
  CPMResult,
  ResourceConflict
} from '@ldesign/gantt-core';

export interface UseGanttOptions {
  container?: Ref<HTMLElement | undefined>;
  config?: GanttConfig;
  tasks?: Task[];
  dependencies?: Dependency[];
  onReady?: (gantt: GanttChart) => void;
}

export interface UseGanttReturn {
  // Refs
  containerRef: Ref<HTMLElement | undefined>;
  ganttInstance: Ref<GanttChart | null>;
  isReady: Ref<boolean>;

  // Data
  tasks: Ref<Task[]>;
  dependencies: Ref<Dependency[]>;
  selectedTasks: Ref<Task[]>;

  // Stats
  stats: {
    totalTasks: Ref<number>;
    completedTasks: Ref<number>;
    inProgressTasks: Ref<number>;
    delayedTasks: Ref<number>;
    overallProgress: Ref<number>;
  };

  // Critical Path
  criticalPath: Ref<CPMResult | null>;
  criticalTasks: Ref<Task[]>;

  // Resources
  resourceConflicts: Ref<ResourceConflict[]>;
  resourceUtilization: Ref<Map<string, number>>;

  // Methods
  addTask: (task: Partial<Task>) => Task | null;
  updateTask: (taskId: string, updates: Partial<Task>) => Task | null;
  removeTask: (taskId: string) => boolean;

  addDependency: (from: string, to: string, type?: Dependency['type']) => Dependency | null;
  removeDependency: (dependencyId: string) => boolean;

  calculateCriticalPath: () => CPMResult | null;
  detectResourceConflicts: () => ResourceConflict[];
  autoSchedule: () => void;

  // View Control
  zoomIn: () => void;
  zoomOut: () => void;
  zoomToFit: () => void;
  scrollToTask: (taskId: string) => void;
  scrollToToday: () => void;

  // Export
  exportToPNG: () => Promise<Blob | null>;
  exportToPDF: () => Promise<Blob | null>;
  exportToExcel: () => Promise<Blob | null>;

  // Undo/Redo
  undo: () => void;
  redo: () => void;
  canUndo: Ref<boolean>;
  canRedo: Ref<boolean>;

  // Lifecycle
  refresh: () => void;
  destroy: () => void;
}

export function useGantt(options: UseGanttOptions = {}): UseGanttReturn {
  // Refs
  const containerRef = options.container || ref<HTMLElement>();
  const ganttInstance = ref<GanttChart | null>(null);
  const isReady = ref(false);

  // Data
  const tasks = ref<Task[]>(options.tasks || []);
  const dependencies = ref<Dependency[]>(options.dependencies || []);
  const selectedTasks = ref<Task[]>([]);

  // Stats
  const totalTasks = ref(0);
  const completedTasks = ref(0);
  const inProgressTasks = ref(0);
  const delayedTasks = ref(0);
  const overallProgress = ref(0);

  // Critical Path
  const criticalPath = ref<CPMResult | null>(null);
  const criticalTasks = ref<Task[]>([]);

  // Resources
  const resourceConflicts = ref<ResourceConflict[]>([]);
  const resourceUtilization = ref<Map<string, number>>(new Map());

  // Undo/Redo
  const canUndo = ref(false);
  const canRedo = ref(false);

  // Initialize Gantt
  const initGantt = () => {
    if (!containerRef.value || ganttInstance.value) return;

    try {
      const config: GanttConfig = {
        ...options.config,
        tasks: tasks.value,
        dependencies: dependencies.value,

        // Callbacks
        onTaskClick: (task: Task) => {
          selectedTasks.value = [task];
        },

        onTaskUpdate: (task: Task, changes: Partial<Task>) => {
          updateStats();
        },

        onTaskCreate: (task: Task) => {
          tasks.value.push(task);
          updateStats();
        },

        onTaskDelete: (taskId: string) => {
          const index = tasks.value.findIndex(t => t.id === taskId);
          if (index !== -1) {
            tasks.value.splice(index, 1);
          }
          updateStats();
        },

        onChange: (canUndoNow: boolean, canRedoNow: boolean) => {
          canUndo.value = canUndoNow;
          canRedo.value = canRedoNow;
        },
      };

      ganttInstance.value = createGantt(containerRef.value, config);
      isReady.value = true;

      // Initial stats update
      updateStats();

      // Call ready callback
      if (options.onReady) {
        options.onReady(ganttInstance.value);
      }
    } catch (error) {
      console.error('Failed to initialize Gantt:', error);
    }
  };

  // Update statistics
  const updateStats = () => {
    if (!ganttInstance.value) return;

    const allTasks = ganttInstance.value.getTasks();
    const now = new Date();

    totalTasks.value = allTasks.length;
    completedTasks.value = allTasks.filter(t => t.progress === 100).length;
    inProgressTasks.value = allTasks.filter(t => t.progress > 0 && t.progress < 100).length;
    delayedTasks.value = allTasks.filter(t => t.endDate < now && t.progress < 100).length;

    const totalProgress = allTasks.reduce((sum, t) => sum + t.progress, 0);
    overallProgress.value = allTasks.length > 0
      ? Math.round(totalProgress / allTasks.length)
      : 0;
  };

  // Task methods
  const addTask = (taskData: Partial<Task>): Task | null => {
    if (!ganttInstance.value) return null;

    const task = ganttInstance.value.addTask({
      name: taskData.name || '新任务',
      startDate: taskData.startDate || new Date(),
      endDate: taskData.endDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      progress: taskData.progress || 0,
      duration: taskData.duration || 5,
      ...taskData,
    });

    tasks.value = ganttInstance.value.getTasks();
    return task;
  };

  const updateTask = (taskId: string, updates: Partial<Task>): Task | null => {
    if (!ganttInstance.value) return null;

    const task = ganttInstance.value.updateTask(taskId, updates);
    if (task) {
      tasks.value = ganttInstance.value.getTasks();
    }
    return task;
  };

  const removeTask = (taskId: string): boolean => {
    if (!ganttInstance.value) return false;

    const success = ganttInstance.value.removeTask(taskId);
    if (success) {
      tasks.value = ganttInstance.value.getTasks();
    }
    return success;
  };

  // Dependency methods
  const addDependency = (from: string, to: string, type: Dependency['type'] = 'FS'): Dependency | null => {
    if (!ganttInstance.value) return null;

    const dependency = ganttInstance.value.addDependency({
      from,
      to,
      type,
    });

    if (dependency) {
      dependencies.value = [...dependencies.value, dependency];
    }
    return dependency;
  };

  const removeDependency = (dependencyId: string): boolean => {
    if (!ganttInstance.value) return false;

    const success = ganttInstance.value.removeDependency(dependencyId);
    if (success) {
      dependencies.value = dependencies.value.filter(d => d.id !== dependencyId);
    }
    return success;
  };

  // Analysis methods
  const calculateCriticalPath = (): CPMResult | null => {
    if (!ganttInstance.value) return null;

    const result = ganttInstance.value.getCriticalPath();
    if (result) {
      criticalPath.value = result;
      criticalTasks.value = result.criticalTasks;
    }
    return result;
  };

  const detectResourceConflicts = (): ResourceConflict[] => {
    if (!ganttInstance.value) return [];

    const resourceManager = ganttInstance.value['resourceManager'];
    if (resourceManager && resourceManager.detectConflicts) {
      const conflicts = resourceManager.detectConflicts();
      resourceConflicts.value = conflicts;
      return conflicts;
    }
    return [];
  };

  const autoSchedule = (): void => {
    if (!ganttInstance.value) return;

    const scheduler = ganttInstance.value['autoScheduler'];
    if (scheduler && scheduler.schedule) {
      const result = scheduler.schedule();
      if (result) {
        tasks.value = result.tasks;
        ganttInstance.value.render();
        updateStats();
      }
    }
  };

  // View control methods
  const zoomIn = () => ganttInstance.value?.zoomIn();
  const zoomOut = () => ganttInstance.value?.zoomOut();
  const zoomToFit = () => {
    if (!ganttInstance.value) return;
    // TODO: Implement zoom to fit
  };

  const scrollToTask = (taskId: string) => {
    if (!ganttInstance.value) return;

    const task = ganttInstance.value.getTask(taskId);
    if (task) {
      // TODO: Implement scroll to task
    }
  };

  const scrollToToday = () => {
    if (!ganttInstance.value) return;
    // TODO: Implement scroll to today
  };

  // Export methods
  const exportToPNG = async (): Promise<Blob | null> => {
    if (!ganttInstance.value) return null;

    try {
      return await ganttInstance.value.exportToPNG();
    } catch (error) {
      console.error('Export to PNG failed:', error);
      return null;
    }
  };

  const exportToPDF = async (): Promise<Blob | null> => {
    if (!ganttInstance.value) return null;

    try {
      return await ganttInstance.value.exportToPDF();
    } catch (error) {
      console.error('Export to PDF failed:', error);
      return null;
    }
  };

  const exportToExcel = async (): Promise<Blob | null> => {
    if (!ganttInstance.value) return null;

    try {
      return ganttInstance.value.exportToExcel();
    } catch (error) {
      console.error('Export to Excel failed:', error);
      return null;
    }
  };

  // Undo/Redo methods
  const undo = () => {
    if (!ganttInstance.value) return;

    const undoManager = ganttInstance.value['undoManager'];
    if (undoManager && undoManager.undo) {
      undoManager.undo();
      tasks.value = ganttInstance.value.getTasks();
      updateStats();
    }
  };

  const redo = () => {
    if (!ganttInstance.value) return;

    const undoManager = ganttInstance.value['undoManager'];
    if (undoManager && undoManager.redo) {
      undoManager.redo();
      tasks.value = ganttInstance.value.getTasks();
      updateStats();
    }
  };

  // Lifecycle methods
  const refresh = () => {
    if (!ganttInstance.value) return;

    ganttInstance.value.render();
    updateStats();
  };

  const destroy = () => {
    if (ganttInstance.value) {
      ganttInstance.value.destroy();
      ganttInstance.value = null;
      isReady.value = false;
    }
  };

  // Watch for container changes
  watch(containerRef, (newContainer) => {
    if (newContainer && !ganttInstance.value) {
      initGantt();
    }
  });

  // Watch for task changes
  watch(tasks, (newTasks) => {
    if (ganttInstance.value && isReady.value) {
      ganttInstance.value.updateConfig({ tasks: newTasks });
      ganttInstance.value.render();
    }
  }, { deep: true });

  // Watch for dependency changes
  watch(dependencies, (newDeps) => {
    if (ganttInstance.value && isReady.value) {
      ganttInstance.value.updateConfig({ dependencies: newDeps });
      ganttInstance.value.render();
    }
  }, { deep: true });

  // Mount
  onMounted(() => {
    if (containerRef.value) {
      initGantt();
    }
  });

  // Unmount
  onUnmounted(() => {
    destroy();
  });

  return {
    // Refs
    containerRef,
    ganttInstance,
    isReady,

    // Data
    tasks,
    dependencies,
    selectedTasks,

    // Stats
    stats: {
      totalTasks,
      completedTasks,
      inProgressTasks,
      delayedTasks,
      overallProgress,
    },

    // Critical Path
    criticalPath,
    criticalTasks,

    // Resources
    resourceConflicts,
    resourceUtilization,

    // Methods
    addTask,
    updateTask,
    removeTask,
    addDependency,
    removeDependency,
    calculateCriticalPath,
    detectResourceConflicts,
    autoSchedule,

    // View Control
    zoomIn,
    zoomOut,
    zoomToFit,
    scrollToTask,
    scrollToToday,

    // Export
    exportToPNG,
    exportToPDF,
    exportToExcel,

    // Undo/Redo
    undo,
    redo,
    canUndo,
    canRedo,

    // Lifecycle
    refresh,
    destroy,
  };
}