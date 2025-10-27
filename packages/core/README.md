# @ldesign/gantt-core

企业级甘特图核心库 - 框架无关的纯 JavaScript/TypeScript 实现。

## 特性

- 🚀 **高性能**: 支持 5000+ 任务流畅渲染
- 📦 **零依赖**: 核心功能不依赖任何框架
- 🎯 **功能完整**: 包含所有企业级功能
- 💪 **TypeScript**: 完整的类型定义
- 🔧 **可扩展**: 模块化设计，易于扩展

## 安装

```bash
npm install @ldesign/gantt-core date-fns
```

## 使用

```typescript
import { createGantt } from '@ldesign/gantt-core';

const gantt = createGantt('#container', {
  tasks: [
    {
      id: '1',
      name: '任务1',
      startDate: new Date(),
      endDate: new Date(),
      progress: 50,
      duration: 5,
    },
  ],
  enableVirtualScroll: true,
  enableCriticalPath: true,
});
```

## 文档

完整文档请查看主仓库: [@ldesign/gantt](../../README.md)

## License

MIT © 2025 LDesign

