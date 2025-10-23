/**
 * React GanttChart Component
 */

import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { GanttChart as GanttChartCore } from '../../../core/gantt-chart';
import type { GanttConfig, Task, Dependency } from '../../../types';

export interface GanttChartProps {
  config: GanttConfig;
  value?: Task[];
  onTaskClick?: (task: Task) => void;
  onTaskUpdate?: (task: Task, changes: Partial<Task>) => void;
  onTaskCreate?: (task: Task) => void;
  onTaskDelete?: (taskId: string) => void;
  onDependencyCreate?: (dep: Dependency) => void;
  onDependencyDelete?: (depId: string) => void;
  onRenderComplete?: () => void;
  onChange?: (tasks: Task[]) => void;
  className?: string;
  style?: React.CSSProperties;
}

export interface GanttChartRef {
  getInstance: () => GanttChartCore | null;
  getTasks: () => Task[] | undefined;
  addTask: (task: any) => Task | undefined;
  updateTask: (id: string, updates: any) => Task | null | undefined;
  removeTask: (id: string) => boolean | undefined;
  addDependency: (dep: any) => Dependency | undefined;
  removeDependency: (id: string) => boolean | undefined;
  getCriticalPath: () => any;
  zoomIn: () => void;
  zoomOut: () => void;
  exportToPNG: () => Promise<Blob | undefined>;
  exportToPDF: () => Promise<Blob | undefined>;
  exportToExcel: () => Blob | undefined;
  render: () => void;
}

export const GanttChart = forwardRef<GanttChartRef, GanttChartProps>((props, ref) => {
  const {
    config,
    value,
    onTaskClick,
    onTaskUpdate,
    onTaskCreate,
    onTaskDelete,
    onDependencyCreate,
    onDependencyDelete,
    onRenderComplete,
    onChange,
    className = 'ldesign-gantt-chart',
    style = { width: '100%', height: '100%' },
  } = props;

  const containerRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<GanttChartCore | null>(null);

  // 初始化
  useEffect(() => {
    if (!containerRef.current) return;

    instanceRef.current = new GanttChartCore(containerRef.current, {
      ...config,
      onTaskClick: (task) => {
        onTaskClick?.(task);
      },
      onTaskUpdate: (task, changes) => {
        onTaskUpdate?.(task, changes);
        onChange?.(instanceRef.current?.getTasks() || []);
      },
      onTaskCreate: (task) => {
        onTaskCreate?.(task);
        onChange?.(instanceRef.current?.getTasks() || []);
      },
      onTaskDelete: (taskId) => {
        onTaskDelete?.(taskId);
        onChange?.(instanceRef.current?.getTasks() || []);
      },
      onDependencyCreate: (dep) => {
        onDependencyCreate?.(dep);
      },
      onDependencyDelete: (depId) => {
        onDependencyDelete?.(depId);
      },
      onRenderComplete: () => {
        onRenderComplete?.();
      },
    });

    return () => {
      if (instanceRef.current) {
        instanceRef.current.destroy();
        instanceRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 监听配置变化
  useEffect(() => {
    if (instanceRef.current) {
      instanceRef.current.updateConfig(config);
    }
  }, [config]);

  // 监听 value 变化
  useEffect(() => {
    if (instanceRef.current && value) {
      instanceRef.current.updateConfig({ tasks: value });
    }
  }, [value]);

  // 暴露方法
  useImperativeHandle(ref, () => ({
    getInstance: () => instanceRef.current,
    getTasks: () => instanceRef.current?.getTasks(),
    addTask: (task) => instanceRef.current?.addTask(task),
    updateTask: (id, updates) => instanceRef.current?.updateTask(id, updates),
    removeTask: (id) => instanceRef.current?.removeTask(id),
    addDependency: (dep) => instanceRef.current?.addDependency(dep),
    removeDependency: (id) => instanceRef.current?.removeDependency(id),
    getCriticalPath: () => instanceRef.current?.getCriticalPath(),
    zoomIn: () => instanceRef.current?.zoomIn(),
    zoomOut: () => instanceRef.current?.zoomOut(),
    exportToPNG: () => instanceRef.current?.exportToPNG() || Promise.resolve(undefined),
    exportToPDF: () => instanceRef.current?.exportToPDF() || Promise.resolve(undefined),
    exportToExcel: () => instanceRef.current?.exportToExcel(),
    render: () => instanceRef.current?.render(),
  }));

  return <div ref={containerRef} className={className} style={style} />;
});

GanttChart.displayName = 'GanttChart';

export default GanttChart;

