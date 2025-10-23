/**
 * useGantt Hook
 */

import { useRef, useState, useEffect, useCallback } from 'react';
import { GanttChart } from '../../../core/gantt-chart';
import type { GanttConfig, Task, Dependency, CPMResult } from '../../../types';

export interface UseGanttOptions {
  /** 配置对象 */
  config: GanttConfig;

  /** 是否自动初始化 */
  autoInit?: boolean;
}

export interface UseGanttReturn {
  /** 容器引用 */
  containerRef: React.RefObject<HTMLDivElement>;

  /** 甘特图实例 */
  instance: GanttChart | null;

  /** 任务列表 */
  tasks: Task[];

  /** 关键路径 */
  criticalPath: Task[];

  /** 是否已初始化 */
  isReady: boolean;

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
  const { config, autoInit = true } = options;

  const containerRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<GanttChart | null>(null);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [criticalPath, setCriticalPath] = useState<Task[]>([]);
  const [isReady, setIsReady] = useState(false);

  const init = useCallback(() => {
    if (!containerRef.current) {
      console.warn('容器元素尚未挂载');
      return;
    }

    if (instanceRef.current) {
      console.warn('甘特图已初始化');
      return;
    }

    instanceRef.current = new GanttChart(containerRef.current, {
      ...config,
      onTaskUpdate: (task) => {
        setTasks(instanceRef.current?.getTasks() || []);
        config.onTaskUpdate?.(task, {});
      },
      onTaskCreate: (task) => {
        setTasks(instanceRef.current?.getTasks() || []);
        config.onTaskCreate?.(task);
      },
      onTaskDelete: (taskId) => {
        setTasks(instanceRef.current?.getTasks() || []);
        config.onTaskDelete?.(taskId);
      },
      onRenderComplete: () => {
        setIsReady(true);
        config.onRenderComplete?.();
      },
    });

    setTasks(instanceRef.current.getTasks());
  }, [config]);

  const destroy = useCallback(() => {
    if (instanceRef.current) {
      instanceRef.current.destroy();
      instanceRef.current = null;
      setIsReady(false);
    }
  }, []);

  const addTask = useCallback((taskData: any) => {
    if (!instanceRef.current) return;
    const task = instanceRef.current.addTask(taskData);
    setTasks(instanceRef.current.getTasks());
    return task;
  }, []);

  const updateTask = useCallback((id: string, updates: any) => {
    if (!instanceRef.current) return;
    const task = instanceRef.current.updateTask(id, updates);
    setTasks(instanceRef.current.getTasks());
    return task;
  }, []);

  const removeTask = useCallback((id: string) => {
    if (!instanceRef.current) return;
    const success = instanceRef.current.removeTask(id);
    setTasks(instanceRef.current.getTasks());
    return success;
  }, []);

  const addDependency = useCallback((dep: any) => {
    return instanceRef.current?.addDependency(dep);
  }, []);

  const removeDependency = useCallback((id: string) => {
    return instanceRef.current?.removeDependency(id);
  }, []);

  const calculateCriticalPath = useCallback(() => {
    if (!instanceRef.current) return;
    const result = instanceRef.current.getCriticalPath();
    if (result) {
      setCriticalPath(result.criticalTasks);
    }
  }, []);

  const zoomIn = useCallback(() => instanceRef.current?.zoomIn(), []);
  const zoomOut = useCallback(() => instanceRef.current?.zoomOut(), []);

  const exportToPNG = useCallback(async () => instanceRef.current?.exportToPNG(), []);
  const exportToPDF = useCallback(async () => instanceRef.current?.exportToPDF(), []);
  const exportToExcel = useCallback(() => instanceRef.current?.exportToExcel(), []);

  const render = useCallback(() => instanceRef.current?.render(), []);

  // 自动初始化
  useEffect(() => {
    if (autoInit) {
      init();
    }

    return () => {
      destroy();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    containerRef,
    instance: instanceRef.current,
    tasks,
    criticalPath,
    isReady,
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

