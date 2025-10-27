/**
 * React Hook for Gantt Chart
 */

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { createGantt, type GanttChart } from '@ldesign/gantt-core';
import type {
  Task,
  Dependency,
  GanttConfig,
  CPMResult,
  ResourceConflict
} from '@ldesign/gantt-core';

export interface UseGanttOptions {
  config?: GanttConfig;
  tasks?: Task[];
  dependencies?: Dependency[];
  onReady?: (gantt: GanttChart) => void;
}

export interface UseGanttReturn {
  // Refs
  containerRef: React.RefObject<HTMLDivElement>;
  ganttInstance: GanttChart | null;
  isReady: boolean;

  // Data
  tasks: Task[];
  dependencies: Dependency[];
  selectedTasks: Task[];

  // Stats
  stats: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    delayedTasks: number;
    overallProgress: number;
  };

  // Critical Path
  criticalPath: CPMResult | null;
  criticalTasks: Task[];

  // Resources
  resourceConflicts: ResourceConflict[];
  resourceUtilization: Map<string, number>;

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
  canUndo: boolean;
  canRedo: boolean;

  // Lifecycle
  refresh: () => void;
  destroy: () => void;
}

export function useGantt(options: UseGanttOptions = {}): UseGanttReturn {
  // Refs
  const containerRef = useRef<HTMLDivElement>(null);
  const ganttRef = useRef<GanttChart | null>(null);

  // State
  const [isReady, setIsReady] = useState(false);
  const [tasks, setTasks] = useState<Task[]>(options.tasks || []);
  const [dependencies, setDependencies] = useState<Dependency[]>(options.dependencies || []);
  const [selectedTasks, setSelectedTasks] = useState<Task[]>([]);
  const [criticalPath, setCriticalPath] = useState<CPMResult | null>(null);
  const [criticalTasks, setCriticalTasks] = useState<Task[]>([]);
  const [resourceConflicts, setResourceConflicts] = useState<ResourceConflict[]>([]);
  const [resourceUtilization, setResourceUtilization] = useState<Map<string, number>>(new Map());
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Calculate stats
  const stats = useMemo(() => {
    const now = new Date();
    return {
      totalTasks: tasks.length,
      completedTasks: tasks.filter(t => t.progress === 100).length,
      inProgressTasks: tasks.filter(t => t.progress > 0 && t.progress < 100).length,
      delayedTasks: tasks.filter(t => t.endDate < now && t.progress < 100).length,
      overallProgress: tasks.length > 0
        ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length)
        : 0,
    };
  }, [tasks]);

  // Initialize Gantt
  const initGantt = useCallback(() => {
    if (!containerRef.current || ganttRef.current) return;

    try {
      const config: GanttConfig = {
        ...options.config,
        tasks,
        dependencies,

        // Callbacks
        onTaskClick: (task: Task) => {
          setSelectedTasks([task]);
        },

        onTaskUpdate: (task: Task, changes: Partial<Task>) => {
          setTasks(prev => {
            const index = prev.findIndex(t => t.id === task.id);
            if (index !== -1) {
              const newTasks = [...prev];
              newTasks[index] = { ...newTasks[index], ...changes };
              return newTasks;
            }
            return prev;
          });
        },

        onTaskCreate: (task: Task) => {
          setTasks(prev => [...prev, task]);
        },

        onTaskDelete: (taskId: string) => {
          setTasks(prev => prev.filter(t => t.id !== taskId));
        },

        onChange: (canUndoNow: boolean, canRedoNow: boolean) => {
          setCanUndo(canUndoNow);
          setCanRedo(canRedoNow);
        },
      };

      ganttRef.current = createGantt(containerRef.current, config);
      setIsReady(true);

      // Call ready callback
      if (options.onReady) {
        options.onReady(ganttRef.current);
      }
    } catch (error) {
      console.error('Failed to initialize Gantt:', error);
    }
  }, [options, tasks, dependencies]);

  // Task methods
  const addTask = useCallback((taskData: Partial<Task>): Task | null => {
    if (!ganttRef.current) return null;

    const task = ganttRef.current.addTask({
      name: taskData.name || 'New Task',
      startDate: taskData.startDate || new Date(),
      endDate: taskData.endDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      progress: taskData.progress || 0,
      duration: taskData.duration || 5,
      ...taskData,
    });

    if (task) {
      setTasks(ganttRef.current.getTasks());
    }
    return task;
  }, []);

  const updateTask = useCallback((taskId: string, updates: Partial<Task>): Task | null => {
    if (!ganttRef.current) return null;

    const task = ganttRef.current.updateTask(taskId, updates);
    if (task) {
      setTasks(ganttRef.current.getTasks());
    }
    return task;
  }, []);

  const removeTask = useCallback((taskId: string): boolean => {
    if (!ganttRef.current) return false;

    const success = ganttRef.current.removeTask(taskId);
    if (success) {
      setTasks(ganttRef.current.getTasks());
    }
    return success;
  }, []);

  // Dependency methods
  const addDependency = useCallback((from: string, to: string, type: Dependency['type'] = 'FS'): Dependency | null => {
    if (!ganttRef.current) return null;

    const dependency = ganttRef.current.addDependency({
      from,
      to,
      type,
    });

    if (dependency) {
      setDependencies(prev => [...prev, dependency]);
    }
    return dependency;
  }, []);

  const removeDependency = useCallback((dependencyId: string): boolean => {
    if (!ganttRef.current) return false;

    const success = ganttRef.current.removeDependency(dependencyId);
    if (success) {
      setDependencies(prev => prev.filter(d => d.id !== dependencyId));
    }
    return success;
  }, []);

  // Analysis methods
  const calculateCriticalPath = useCallback((): CPMResult | null => {
    if (!ganttRef.current) return null;

    const result = ganttRef.current.getCriticalPath();
    if (result) {
      setCriticalPath(result);
      setCriticalTasks(result.criticalTasks);
    }
    return result;
  }, []);

  const detectResourceConflicts = useCallback((): ResourceConflict[] => {
    if (!ganttRef.current) return [];

    const resourceManager = (ganttRef.current as any).resourceManager;
    if (resourceManager && resourceManager.detectConflicts) {
      const conflicts = resourceManager.detectConflicts();
      setResourceConflicts(conflicts);
      return conflicts;
    }
    return [];
  }, []);

  const autoSchedule = useCallback((): void => {
    if (!ganttRef.current) return;

    const scheduler = (ganttRef.current as any).autoScheduler;
    if (scheduler && scheduler.schedule) {
      const result = scheduler.schedule();
      if (result) {
        setTasks(result.tasks);
        ganttRef.current.render();
      }
    }
  }, []);

  // View control methods
  const zoomIn = useCallback(() => ganttRef.current?.zoomIn(), []);
  const zoomOut = useCallback(() => ganttRef.current?.zoomOut(), []);
  const zoomToFit = useCallback(() => {
    // TODO: Implement zoom to fit
  }, []);

  const scrollToTask = useCallback((taskId: string) => {
    if (!ganttRef.current) return;

    const task = ganttRef.current.getTask(taskId);
    if (task) {
      // TODO: Implement scroll to task
    }
  }, []);

  const scrollToToday = useCallback(() => {
    // TODO: Implement scroll to today
  }, []);

  // Export methods
  const exportToPNG = useCallback(async (): Promise<Blob | null> => {
    if (!ganttRef.current) return null;

    try {
      return await ganttRef.current.exportToPNG();
    } catch (error) {
      console.error('Export to PNG failed:', error);
      return null;
    }
  }, []);

  const exportToPDF = useCallback(async (): Promise<Blob | null> => {
    if (!ganttRef.current) return null;

    try {
      return await ganttRef.current.exportToPDF();
    } catch (error) {
      console.error('Export to PDF failed:', error);
      return null;
    }
  }, []);

  const exportToExcel = useCallback(async (): Promise<Blob | null> => {
    if (!ganttRef.current) return null;

    try {
      return ganttRef.current.exportToExcel();
    } catch (error) {
      console.error('Export to Excel failed:', error);
      return null;
    }
  }, []);

  // Undo/Redo methods
  const undo = useCallback(() => {
    if (!ganttRef.current) return;

    const undoManager = (ganttRef.current as any).undoManager;
    if (undoManager && undoManager.undo) {
      undoManager.undo();
      setTasks(ganttRef.current.getTasks());
    }
  }, []);

  const redo = useCallback(() => {
    if (!ganttRef.current) return;

    const undoManager = (ganttRef.current as any).undoManager;
    if (undoManager && undoManager.redo) {
      undoManager.redo();
      setTasks(ganttRef.current.getTasks());
    }
  }, []);

  // Lifecycle methods
  const refresh = useCallback(() => {
    if (!ganttRef.current) return;
    ganttRef.current.render();
  }, []);

  const destroy = useCallback(() => {
    if (ganttRef.current) {
      ganttRef.current.destroy();
      ganttRef.current = null;
      setIsReady(false);
    }
  }, []);

  // Effects
  useEffect(() => {
    initGantt();

    return () => {
      destroy();
    };
  }, []); // Only run on mount/unmount

  useEffect(() => {
    if (!ganttRef.current || !isReady) return;

    ganttRef.current.updateConfig({ tasks });
    ganttRef.current.render();
  }, [tasks, isReady]);

  useEffect(() => {
    if (!ganttRef.current || !isReady) return;

    ganttRef.current.updateConfig({ dependencies });
    ganttRef.current.render();
  }, [dependencies, isReady]);

  return {
    // Refs
    containerRef,
    ganttInstance: ganttRef.current,
    isReady,

    // Data
    tasks,
    dependencies,
    selectedTasks,

    // Stats
    stats,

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