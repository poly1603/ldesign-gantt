# @ldesign/gantt-lit

企业级甘特图 Lit Web Component。

## 安装

```bash
npm install @ldesign/gantt-lit lit
```

## 使用

### HTML 方式

```html
<!DOCTYPE html>
<html>
<head>
  <script type="module">
    import '@ldesign/gantt-lit';
    
    const gantt = document.querySelector('ldesign-gantt');
    gantt.tasks = [
      {
        id: '1',
        name: '任务1',
        startDate: new Date(),
        endDate: new Date(),
        progress: 50,
        duration: 5,
      },
    ];
    
    gantt.addEventListener('task-click', (e) => {
      console.log('Task clicked:', e.detail);
    });
  </script>
</head>
<body>
  <ldesign-gantt
    style="height: 600px"
    enable-virtual-scroll
    enable-critical-path
  ></ldesign-gantt>
</body>
</html>
```

### JavaScript/TypeScript

```typescript
import { LDesignGantt } from '@ldesign/gantt-lit';

const gantt = document.createElement('ldesign-gantt');
gantt.tasks = [
  {
    id: '1',
    name: '任务1',
    startDate: new Date(),
    endDate: new Date(),
    progress: 50,
    duration: 5,
  },
];

gantt.addEventListener('task-update', (e) => {
  console.log('Task updated:', e.detail);
});

document.body.appendChild(gantt);
```

## 属性

- `tasks` - 任务列表
- `dependencies` - 依赖关系
- `config` - 配置对象
- `enable-virtual-scroll` - 启用虚拟滚动
- `enable-critical-path` - 启用关键路径
- `enable-drag` - 启用拖拽
- `time-scale` - 时间刻度

## 方法

- `zoomIn()` - 放大
- `zoomOut()` - 缩小
- `exportToPNG()` - 导出 PNG
- `exportToPDF()` - 导出 PDF
- `exportToExcel()` - 导出 Excel
- `getCriticalPath()` - 获取关键路径
- `refresh()` - 刷新

## 事件

- `task-click` - 任务点击
- `task-update` - 任务更新
- `task-create` - 任务创建
- `task-delete` - 任务删除

## 文档

完整文档请查看主仓库: [@ldesign/gantt](../../README.md)

## License

MIT © 2025 LDesign

