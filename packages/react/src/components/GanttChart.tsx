/**
 * React Gantt Chart Component
 */

import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { createGantt, type GanttChart as GanttChartInstance } from '@ldesign/gantt-core';
import type {
  Task,
  Dependency,
  Milestone,
  Resource,
  GanttConfig,
  CPMResult,
  ResourceConflict
} from '@ldesign/gantt-core';

export interface GanttChartProps {
  // Data
  tasks: Task[];
  dependencies?: Dependency[];
  milestones?: Milestone[];
  resources?: Resource[];

  // Config
  config?: Partial<GanttConfig>;

  // Dimensions
  height?: number | string;
  width?: number | string;

  // Features
  readonly?: boolean;
  enableVirtualScroll?: boolean;
  enableDrag?: boolean;
  enableResize?: boolean;
  enableCriticalPath?: boolean;
  enableAutoSchedule?: boolean;
  enableUndoRedo?: boolean;

  // View
  timeScale?: 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';
  theme?: 'light' | 'dark' | 'auto';

  // Callbacks
  onTaskClick?: (task: Task) => void;
  onTaskDoubleClick?: (task: Task) => void;
  onTaskUpdate?: (task: Task, changes: Partial<Task>) => void;
  onTaskCreate?: (task: Task) => void;
  onTaskDelete?: (taskId: string) => void;
  onDependencyCreate?: (dependency: Dependency) => void;
  onDependencyDelete?: (dependencyId: string) => void;
  onZoomChange?: (scale: string) => void;
  onCriticalPathChange?: (tasks: Task[]) => void;
  onReady?: (gantt: GanttChartInstance) => void;

  // Slots
  toolbar?: React.ReactNode;
  statusbar?: React.ReactNode;
  contextMenu?: (task: Task, close: () => void) => React.ReactNode;

  // Class names
  className?: string;
  containerClassName?: string;
  toolbarClassName?: string;
  statusbarClassName?: string;
}

export interface GanttChartRef {
  gantt: GanttChartInstance | null;
  zoomIn: () => void;
  zoomOut: () => void;
  fitToScreen: () => void;
  getCriticalPath: () => CPMResult | null;
  exportToPNG: () => Promise<Blob>;
  exportToPDF: () => Promise<Blob>;
  exportToExcel: () => Blob;
  undo: () => void;
  redo: () => void;
  refresh: () => void;
  updateStats: () => void;
}

interface GanttStats {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  delayedTasks: number;
  overallProgress: number;
  criticalTasks: number;
  resourceConflicts: number;
}

export const GanttChart = forwardRef<GanttChartRef, GanttChartProps>((props, ref) => {
  const {
    tasks,
    dependencies = [],
    milestones = [],
    resources = [],
    config = {},
    height = 600,
    width = '100%',
    readonly = false,
    enableVirtualScroll = true,
    enableDrag = true,
    enableResize = true,
    enableCriticalPath = false,
    enableAutoSchedule = false,
    enableUndoRedo = true,
    timeScale = 'day',
    theme = 'light',
    onTaskClick,
    onTaskDoubleClick,
    onTaskUpdate,
    onTaskCreate,
    onTaskDelete,
    onDependencyCreate,
    onDependencyDelete,
    onZoomChange,
    onCriticalPathChange,
    onReady,
    toolbar,
    statusbar,
    contextMenu,
    className = '',
    containerClassName = '',
    toolbarClassName = '',
    statusbarClassName = '',
  } = props;

  // Refs
  const containerRef = useRef<HTMLDivElement>(null);
  const ganttRef = useRef<GanttChartInstance | null>(null);

  // State
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 });
  const [stats, setStats] = useState<GanttStats>({
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    delayedTasks: 0,
    overallProgress: 0,
    criticalTasks: 0,
    resourceConflicts: 0,
  });

  // Update statistics
  const updateStats = useCallback(() => {
    if (!ganttRef.current) return;

    const allTasks = ganttRef.current.getTasks();
    const now = new Date();

    setStats({
      totalTasks: allTasks.length,
      completedTasks: allTasks.filter(t => t.progress === 100).length,
      inProgressTasks: allTasks.filter(t => t.progress > 0 && t.progress < 100).length,
      delayedTasks: allTasks.filter(t => t.endDate < now && t.progress < 100).length,
      overallProgress: allTasks.length > 0
        ? Math.round(allTasks.reduce((sum, t) => sum + t.progress, 0) / allTasks.length)
        : 0,
      criticalTasks: stats.criticalTasks,
      resourceConflicts: 0, // TODO: Get from resource manager
    });
  }, [stats.criticalTasks]);

  // Create config
  const createConfig = useCallback((): GanttConfig => {
    return {
      ...config,
      tasks,
      dependencies,
      milestones,
      resources,
      readonly,
      enableVirtualScroll,
      enableDrag: enableDrag && !readonly,
      enableResize: enableResize && !readonly,
      enableCriticalPath,
      enableAutoSchedule,
      enableUndoRedo,
      timeScale,
      theme,

      // Event handlers
      onTaskClick: (task: Task) => {
        setSelectedTask(task);
        onTaskClick?.(task);
      },

      onTaskDoubleClick: (task: Task) => {
        onTaskDoubleClick?.(task);
      },

      onTaskUpdate: (task: Task, changes: Partial<Task>) => {
        onTaskUpdate?.(task, changes);
        updateStats();
      },

      onTaskCreate: (task: Task) => {
        onTaskCreate?.(task);
        updateStats();
      },

      onTaskDelete: (taskId: string) => {
        onTaskDelete?.(taskId);
        updateStats();
      },

      onDependencyCreate: (dependency: Dependency) => {
        onDependencyCreate?.(dependency);
      },

      onDependencyDelete: (dependencyId: string) => {
        onDependencyDelete?.(dependencyId);
      },

      onZoomChange: (scale: string) => {
        onZoomChange?.(scale);
      },

      onCriticalPathChange: (criticalTasks: Task[]) => {
        setStats(prev => ({ ...prev, criticalTasks: criticalTasks.length }));
        onCriticalPathChange?.(criticalTasks);
      },

      onTaskRightClick: (task: Task, event: MouseEvent) => {
        setSelectedTask(task);
        setContextMenuPosition({ x: event.clientX, y: event.clientY });
        setShowContextMenu(true);
        event.preventDefault();
      },
    } as GanttConfig;
  }, [
    config,
    tasks,
    dependencies,
    milestones,
    resources,
    readonly,
    enableVirtualScroll,
    enableDrag,
    enableResize,
    enableCriticalPath,
    enableAutoSchedule,
    enableUndoRedo,
    timeScale,
    theme,
    onTaskClick,
    onTaskDoubleClick,
    onTaskUpdate,
    onTaskCreate,
    onTaskDelete,
    onDependencyCreate,
    onDependencyDelete,
    onZoomChange,
    onCriticalPathChange,
    updateStats,
  ]);

  // Initialize Gantt
  useEffect(() => {
    if (!containerRef.current) return;

    try {
      // Destroy existing instance
      if (ganttRef.current) {
        ganttRef.current.destroy();
      }

      // Create new instance
      const ganttConfig = createConfig();
      ganttRef.current = createGantt(containerRef.current, ganttConfig);

      // Update stats
      updateStats();

      // Call ready callback
      onReady?.(ganttRef.current);
    } catch (error) {
      console.error('Failed to initialize Gantt chart:', error);
    }

    return () => {
      if (ganttRef.current) {
        ganttRef.current.destroy();
        ganttRef.current = null;
      }
    };
  }, []); // Only run on mount/unmount

  // Update on data changes
  useEffect(() => {
    if (!ganttRef.current) return;

    ganttRef.current.updateConfig({ tasks });
    ganttRef.current.render();
    updateStats();
  }, [tasks, updateStats]);

  useEffect(() => {
    if (!ganttRef.current) return;

    ganttRef.current.updateConfig({ dependencies });
    ganttRef.current.render();
  }, [dependencies]);

  useEffect(() => {
    if (!ganttRef.current) return;

    ganttRef.current.updateConfig({ timeScale });
    ganttRef.current.render();
  }, [timeScale]);

  useEffect(() => {
    if (!ganttRef.current) return;

    ganttRef.current.updateConfig({ theme });
    ganttRef.current.render();
  }, [theme]);

  // Close context menu on outside click
  useEffect(() => {
    const handleClick = () => setShowContextMenu(false);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  // Context menu handlers
  const closeContextMenu = useCallback(() => {
    setShowContextMenu(false);
  }, []);

  const handleEdit = useCallback(() => {
    if (selectedTask) {
      onTaskDoubleClick?.(selectedTask);
    }
    closeContextMenu();
  }, [selectedTask, onTaskDoubleClick, closeContextMenu]);

  const handleDelete = useCallback(() => {
    if (selectedTask && ganttRef.current) {
      ganttRef.current.removeTask(selectedTask.id);
    }
    closeContextMenu();
  }, [selectedTask, closeContextMenu]);

  const handleAddChild = useCallback(() => {
    if (selectedTask && ganttRef.current) {
      const newTask = ganttRef.current.addTask({
        name: 'New Subtask',
        parent: selectedTask.id,
        startDate: new Date(selectedTask.startDate),
        endDate: new Date(selectedTask.startDate.getTime() + 5 * 24 * 60 * 60 * 1000),
        progress: 0,
        duration: 5,
      });
      onTaskCreate?.(newTask);
    }
    closeContextMenu();
  }, [selectedTask, onTaskCreate, closeContextMenu]);

  const handleDuplicate = useCallback(() => {
    if (selectedTask && ganttRef.current) {
      const newTask = ganttRef.current.addTask({
        ...selectedTask,
        id: undefined as any,
        name: `${selectedTask.name} (Copy)`,
      });
      onTaskCreate?.(newTask);
    }
    closeContextMenu();
  }, [selectedTask, onTaskCreate, closeContextMenu]);

  // Imperative handle
  useImperativeHandle(ref, () => ({
    gantt: ganttRef.current,
    zoomIn: () => ganttRef.current?.zoomIn(),
    zoomOut: () => ganttRef.current?.zoomOut(),
    fitToScreen: () => {/* TODO */ },
    getCriticalPath: () => ganttRef.current?.getCriticalPath() || null,
    exportToPNG: () => ganttRef.current?.exportToPNG() || Promise.reject(),
    exportToPDF: () => ganttRef.current?.exportToPDF() || Promise.reject(),
    exportToExcel: () => ganttRef.current?.exportToExcel() || new Blob(),
    undo: () => {/* TODO */ },
    redo: () => {/* TODO */ },
    refresh: () => ganttRef.current?.render(),
    updateStats,
  }), [updateStats]);

  // Styles
  const containerStyle: React.CSSProperties = {
    height: typeof height === 'number' ? `${height}px` : height,
    width: typeof width === 'number' ? `${width}px` : width,
  };

  const contextMenuStyle: React.CSSProperties = {
    position: 'fixed',
    left: contextMenuPosition.x,
    top: contextMenuPosition.y,
    zIndex: 9999,
  };

  return (
    <div className={`ldesign-gantt-wrapper ${className}`}>
      {/* Toolbar */}
      {toolbar && (
        <div className={`gantt-toolbar ${toolbarClassName}`}>
          {typeof toolbar === 'function'
            ? toolbar
            : toolbar
          }
        </div>
      )}

      {/* Gantt Container */}
      <div
        ref={containerRef}
        className={`gantt-container ${containerClassName}`}
        style={containerStyle}
      />

      {/* Status Bar */}
      {statusbar && (
        <div className={`gantt-statusbar ${statusbarClassName}`}>
          {typeof statusbar === 'function'
            ? (statusbar as any)(stats)
            : statusbar
          }
        </div>
      )}

      {/* Context Menu */}
      {showContextMenu && selectedTask && (
        <div
          className="gantt-context-menu"
          style={contextMenuStyle}
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu ? (
            contextMenu(selectedTask, closeContextMenu)
          ) : (
            <>
              <div className="menu-item" onClick={handleEdit}>✏️ Edit</div>
              <div className="menu-item" onClick={handleDelete}>🗑️ Delete</div>
              <div className="menu-divider" />
              <div className="menu-item" onClick={handleAddChild}>➕ Add Subtask</div>
              <div className="menu-item" onClick={handleDuplicate}>📋 Duplicate</div>
            </>
          )}
        </div>
      )}

      <style>{`
        .ldesign-gantt-wrapper {
          display: flex;
          flex-direction: column;
          height: 100%;
          position: relative;
        }
        
        .gantt-toolbar {
          flex-shrink: 0;
          padding: 12px;
          background: #f5f5f5;
          border-bottom: 1px solid #e0e0e0;
        }
        
        .gantt-container {
          flex: 1;
          overflow: hidden;
          position: relative;
          background: white;
        }
        
        .gantt-statusbar {
          flex-shrink: 0;
          padding: 8px 12px;
          background: #f5f5f5;
          border-top: 1px solid #e0e0e0;
          font-size: 12px;
          color: #666;
        }
        
        .gantt-context-menu {
          background: white;
          border: 1px solid #d0d0d0;
          border-radius: 4px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
          padding: 4px 0;
          min-width: 150px;
        }
        
        .menu-item {
          padding: 8px 16px;
          cursor: pointer;
          transition: background 0.2s;
          font-size: 14px;
        }
        
        .menu-item:hover {
          background: #f0f0f0;
        }
        
        .menu-divider {
          height: 1px;
          background: #e0e0e0;
          margin: 4px 0;
        }
      `}</style>
    </div>
  );
});

GanttChart.displayName = 'GanttChart';