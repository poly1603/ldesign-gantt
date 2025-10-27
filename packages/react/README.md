# @ldesign/gantt-react

企业级甘特图 React 组件。

## 安装

```bash
npm install @ldesign/gantt-react react react-dom
```

## 使用

### 组件方式

```tsx
import { GanttChart } from '@ldesign/gantt-react';
import { useState } from 'react';

function App() {
  const [tasks, setTasks] = useState([
    {
      id: '1',
      name: '任务1',
      startDate: new Date(),
      endDate: new Date(),
      progress: 50,
      duration: 5,
    },
  ]);
  
  return (
    <GanttChart
      tasks={tasks}
      dependencies={[]}
      height={600}
      enableVirtualScroll
      enableCriticalPath
      onTaskUpdate={(task, changes) => {
        console.log('Task updated:', task, changes);
      }}
      toolbar={
        <>
          <button onClick={() => ganttRef.current?.zoomIn()}>
            Zoom In
          </button>
        </>
      }
    />
  );
}
```

### Hook 方式

```tsx
import { useGantt } from '@ldesign/gantt-react';

function App() {
  const {
    containerRef,
    tasks,
    stats,
    addTask,
    calculateCriticalPath,
    exportToExcel,
  } = useGantt({
    tasks: initialTasks,
  });
  
  return <div ref={containerRef} style={{ height: 600 }} />;
}
```

## 文档

完整文档请查看主仓库: [@ldesign/gantt](../../README.md)

## License

MIT © 2025 LDesign

