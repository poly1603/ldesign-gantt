# @ldesign/gantt - 企业级甘特图 Monorepo

<div align="center">

**🚀 高性能 · 🎯 功能完整 · 🎨 多框架支持**

[![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)](./CHANGELOG.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3+-blue.svg)](./tsconfig.json)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)

</div>

---

## 📦 Packages

| Package | Version | Description |
|---------|---------|-------------|
| [@ldesign/gantt-core](./packages/core) | 2.0.0 | 核心库（框架无关） |
| [@ldesign/gantt-vue](./packages/vue) | 2.0.0 | Vue 3 组件 |
| [@ldesign/gantt-react](./packages/react) | 2.0.0 | React 组件 |
| [@ldesign/gantt-lit](./packages/lit) | 2.0.0 | Lit Web Component |

## ✨ 核心特性

- 🚀 **极致性能** - 支持 5000+ 任务流畅渲染
- 📊 **功能完整** - CPM、资源管理、WBS、基线对比
- 🎨 **多框架** - Vue 3、React、Lit 原生支持
- 💪 **TypeScript** - 完整的类型定义
- 📦 **Tree-shaking** - 按需引入，体积最小
- 🔧 **可扩展** - 模块化设计，易于定制

## 🚀 快速开始

### 安装

选择你使用的框架：

```bash
# Vue 3
npm install @ldesign/gantt-vue

# React
npm install @ldesign/gantt-react

# Lit / 原生 JS
npm install @ldesign/gantt-lit

# 仅核心库
npm install @ldesign/gantt-core
```

### 使用

#### Vue 3

```vue
<template>
  <GanttChart 
    :tasks="tasks" 
    :dependencies="dependencies"
    height="600px"
    enableVirtualScroll
    enableCriticalPath
  />
</template>

<script setup>
import { GanttChart } from '@ldesign/gantt-vue';

const tasks = [
  {
    id: '1',
    name: '任务1',
    startDate: new Date(),
    endDate: new Date(),
    progress: 50,
    duration: 5,
  },
];
</script>
```

#### React

```jsx
import { GanttChart } from '@ldesign/gantt-react';

function App() {
  return (
    <GanttChart
      tasks={tasks}
      dependencies={dependencies}
      height={600}
      enableVirtualScroll
      enableCriticalPath
    />
  );
}
```

#### Lit / Web Component

```html
<script type="module">
  import '@ldesign/gantt-lit';
</script>

<ldesign-gantt 
  enable-virtual-scroll
  enable-critical-path
></ldesign-gantt>
```

#### 原生 JavaScript

```javascript
import { createGantt } from '@ldesign/gantt-core';

const gantt = createGantt('#container', {
  tasks: [...],
  enableVirtualScroll: true,
  enableCriticalPath: true,
});
```

## 📖 文档

- [构建说明](./BUILD_INSTRUCTIONS.md) - 如何构建项目
- [快速启动](./QUICK_START_GUIDE.md) - 3 步启动指南
- [优化总结](./OPTIMIZATION_SUMMARY.md) - 性能优化详情
- [迁移指南](./MIGRATION.md) - 从 v1.0 升级
- [更新日志](./CHANGELOG.md) - 版本历史

## 🏃 本地开发

### 1. 安装依赖

```bash
cd libraries/gantt
pnpm install
```

### 2. 构建所有包

```bash
# 使用一键脚本（推荐）
pwsh build-all.ps1

# 或手动构建
pnpm build:all
```

### 3. 运行示例

```bash
# Vue 示例
pnpm demo:vue

# React 示例
pnpm demo:react

# Lit 示例
pnpm demo:lit
```

## 📊 性能指标

| 指标 | 数值 |
|------|------|
| Core 包大小 | ~45KB gzipped |
| Vue 封装 | +8KB |
| React 封装 | +8KB |
| Lit 封装 | +10KB |
| 最大任务数 | 5000+ |
| 渲染帧率 | 60fps |
| 初始化时间 | <200ms |

## 🌟 功能亮点

### 性能优化
- 虚拟滚动 (VirtualScrollManager)
- 渲染缓存 (RenderCache)
- 批量更新 (BatchUpdateManager)
- 混合渲染 (SVG/Canvas 智能切换)

### 项目管理
- CPM 关键路径算法
- 资源冲突检测
- 自动调度优化
- WBS 工作分解
- 基线对比分析

### 用户体验
- 磁吸对齐拖拽
- 撤销/重做 (50步)
- 实时预览
- 多选操作

### 数据导出
- Excel (多表格 + 图表)
- PDF (高清矢量)
- PNG (截图)
- MS Project (开发中)

## 🤝 贡献

欢迎贡献代码、报告问题或提出建议！

1. Fork 项目
2. 创建功能分支
3. 提交更改
4. 开启 Pull Request

## 📄 许可证

MIT License © 2025 LDesign Team

## 🔗 相关链接

- [GitHub Repository](https://github.com/ldesign/gantt)
- [在线演示](https://ldesign.github.io/gantt)
- [问题反馈](https://github.com/ldesign/gantt/issues)
- [讨论区](https://github.com/ldesign/gantt/discussions)

---

<div align="center">

**Made with ❤️ by LDesign Team**

</div>