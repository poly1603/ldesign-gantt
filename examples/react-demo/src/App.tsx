import { useState, useRef } from 'react';
import { GanttChart, type GanttChartRef, type Task, type Dependency, type GanttConfig } from '@ldesign/gantt-react';
import './App.css';

function App() {
  const ganttRef = useRef<GanttChartRef>(null);

  const [tasks, setTasks] = useState<Task[]>([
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

  const [dependencies] = useState<Dependency[]>([
    { id: 'd1', from: '1', to: '2', type: 'FS' },
    { id: 'd2', from: '2', to: '3', type: 'FS' },
    { id: 'd3', from: '3', to: '4', type: 'FS' },
    { id: 'd4', from: '4', to: '5', type: 'FS' },
  ]);

  const addTask = () => {
    const newTask: Task = {
      id: `task-${Date.now()}`,
      name: '新任务',
      startDate: new Date(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      progress: 0,
      duration: 5,
    };
    setTasks([...tasks, newTask]);
  };

  const showCriticalPath = () => {
    const result = ganttRef.current?.getCriticalPath();
    if (result) {
      alert(`关键路径包含 ${result.criticalTasks.length} 个任务，项目总工期 ${result.projectDuration} 天`);
    }
  };

  const exportExcel = async () => {
    const blob = await ganttRef.current?.exportToExcel();
    if (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'gantt.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleTaskClick = (task: Task) => {
    console.log('Task clicked:', task);
  };

  const handleTaskUpdate = (task: Task, changes: Partial<Task>) => {
    console.log('Task updated:', task, changes);
  };

  return (
    <div className="app">
      <h1>@ldesign/gantt React Demo</h1>

      <div className="toolbar">
        <button onClick={addTask}>➕ 添加任务</button>
        <button onClick={() => ganttRef.current?.zoomIn()}>🔍+ 放大</button>
        <button onClick={() => ganttRef.current?.zoomOut()}>🔍- 缩小</button>
        <button onClick={showCriticalPath}>🔥 关键路径</button>
        <button onClick={exportExcel}>📊 导出Excel</button>
      </div>

      <GanttChart
        ref={ganttRef}
        tasks={tasks}
        dependencies={dependencies}
        height={600}
        enableVirtualScroll
        enableCriticalPath
        enableDrag
        enableResize
        timeScale="week"
        onTaskClick={handleTaskClick}
        onTaskUpdate={handleTaskUpdate}
      />
    </div>
  );
}

export default App;

