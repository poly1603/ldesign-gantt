# 迁移指南：从 v1.0 升级到 v2.0

## 概述

v2.0 是一个重大版本更新，带来了显著的性能提升和新功能。虽然我们尽力保持向后兼容，但某些更改是必要的。

## 重大变更

### 1. 默认启用虚拟滚动

对于超过 100 个任务的项目，虚拟滚动现在默认启用：

```javascript
// v1.0
const gantt = createGantt('#container', {
  tasks: largeTasks // 性能可能较差
});

// v2.0 
const gantt = createGantt('#container', {
  tasks: largeTasks,
  enableVirtualScroll: true // 100+ 任务时自动启用
});

// 如需禁用（不推荐）
const gantt = createGantt('#container', {
  tasks: largeTasks,
  enableVirtualScroll: false
});
```

### 2. 资源管理 API 变更

资源管理已完全重写，提供更强大的功能：

```javascript
// v1.0
gantt.resources = [...];
gantt.checkResourceConflicts(); // 简单检查

// v2.0
const resourceManager = gantt.getResourceManager();

// 检测冲突
const conflicts = resourceManager.detectConflicts();

// 获取优化建议
const suggestions = resourceManager.generateOptimizationSuggestions();

// 获取资源利用率
const utilization = resourceManager.getUtilizationReport();
```

### 3. 任务数据结构扩展

新增了多个可选字段：

```javascript
// v2.0 新增字段
interface Task {
  // ... 原有字段
  
  // 新增
  resourceLoad?: number;      // 资源负载百分比
  cost?: number;             // 成本
  risk?: 'low' | 'medium' | 'high';
  wbsCode?: string;          // WBS 编码
  isCritical?: boolean;      // 是否关键路径
  // 基线相关
  baselineStartDate?: Date;
  baselineEndDate?: Date;
  scheduleVariance?: number;
}
```

### 4. 导入路径变更

框架组件导入方式更新：

```javascript
// v1.0
import GanttChart from '@ldesign/gantt/dist/vue';
import '@ldesign/gantt/dist/style.css';

// v2.0 - Vue
import { GanttChart, useGantt } from '@ldesign/gantt/vue';

// v2.0 - React
import { GanttChart, useGantt } from '@ldesign/gantt/react';

// v2.0 - 样式（如需要）
import '@ldesign/gantt/style.css';
```

### 5. 配置选项重组

某些配置选项已重新组织：

```javascript
// v1.0
const gantt = createGantt('#container', {
  tasks,
  enableDragDrop: true,
  enableCriticalPath: true,
  colors: { ... }
});

// v2.0
const gantt = createGantt('#container', {
  tasks,
  // 拖拽现在分为两个选项
  enableDrag: true,
  enableResize: true,
  enableCriticalPath: true,
  
  // 主题系统
  theme: 'light', // 或 'dark', 'auto', 'custom'
  colors: {
    // 更详细的颜色配置
    taskDefault: '#3498db',
    taskCompleted: '#27ae60',
    taskCritical: '#e74c3c',
    // ...
  }
});
```

## 新功能使用指南

### 1. 撤销/重做

```javascript
// 启用撤销重做
const gantt = createGantt('#container', {
  tasks,
  enableUndoRedo: true // 默认启用
});

// 使用
gantt.undo();
gantt.redo();

// 检查状态
const undoManager = gantt.getUndoManager();
console.log(undoManager.canUndo()); // true/false
console.log(undoManager.canRedo()); // true/false
```

### 2. 基线管理

```javascript
// 创建基线管理器
const baselineManager = gantt.getBaselineManager();

// 创建基线快照
const baseline = baselineManager.createBaseline('项目启动', gantt.getTasks());

// 稍后比较
const comparison = baselineManager.compareWithBaseline(baseline.id, gantt.getTasks());
const report = baselineManager.generateVarianceReport(comparison);
```

### 3. WBS 功能

```javascript
// 创建 WBS 管理器
const wbsManager = gantt.getWBSManager();

// 从任务生成 WBS
const wbsStructure = wbsManager.generateFromTasks(gantt.getTasks());

// 导出 WBS
const wbsExport = wbsManager.export();
```

### 4. 自动调度

```javascript
// 获取自动调度器
const scheduler = gantt.getAutoScheduler();

// 执行调度
const result = scheduler.schedule();

// 应用结果
if (result.conflicts.length === 0) {
  gantt.updateTasks(result.tasks);
}
```

## 性能优化建议

### 1. 大数据集最佳实践

```javascript
// 对于 1000+ 任务
const gantt = createGantt('#container', {
  tasks: largeTasks,
  
  // 性能配置
  enableVirtualScroll: true,
  renderType: 'canvas',        // 使用 Canvas 渲染
  virtualScrollBufferSize: 20, // 增加缓冲区
  renderCacheSize: 2000,       // 增加缓存大小
  batchUpdateDelay: 32,        // 降低更新频率
});
```

### 2. 内存优化

```javascript
// 定期清理缓存
setInterval(() => {
  const cache = gantt.getRenderCache();
  if (cache.getStats().totalSize > 1000) {
    cache.clear();
  }
}, 60000); // 每分钟检查

// 销毁时释放资源
window.addEventListener('beforeunload', () => {
  gantt.destroy();
});
```

## 常见问题

### Q: 升级后滚动性能变差？
A: 确保启用了虚拟滚动：
```javascript
gantt.updateConfig({ enableVirtualScroll: true });
```

### Q: 任务拖拽不工作？
A: v2.0 将拖拽分为两个独立选项：
```javascript
gantt.updateConfig({ 
  enableDrag: true,   // 拖动位置
  enableResize: true  // 调整大小
});
```

### Q: 找不到某些方法？
A: 某些方法移到了子管理器中：
```javascript
// v1.0
gantt.getResourceConflicts();

// v2.0
gantt.getResourceManager().detectConflicts();
```

## 逐步迁移策略

1. **第一步**：更新依赖并测试基本功能
   ```bash
   npm update @ldesign/gantt@^2.0.0
   ```

2. **第二步**：更新导入语句和基本配置

3. **第三步**：逐个启用新功能：
   - 先启用虚拟滚动测试性能
   - 添加撤销/重做支持
   - 集成新的资源管理
   - 实现基线对比

4. **第四步**：优化性能配置

5. **第五步**：清理废弃代码

## 需要帮助？

- 查看[完整文档](./README.md)
- 查看[示例代码](./examples/)
- 提交 [Issue](https://github.com/ldesign/gantt/issues)
- 加入[社区讨论](https://github.com/ldesign/gantt/discussions)

---

感谢您升级到 v2.0！我们相信新版本将为您的项目管理带来更好的体验。


