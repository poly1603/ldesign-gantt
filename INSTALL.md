# 安装与使用指南

## 📦 安装步骤

### 1. 安装依赖

在项目根目录安装 date-fns（如果尚未安装）：

```bash
cd libraries/gantt
npm install
# 或
pnpm install
```

### 2. 构建项目

```bash
npm run build
# 或使用生产模式
npm run build:prod
```

构建后的文件将输出到 `dist/` 目录：

```
dist/
├── index.esm.js        # ESM 格式
├── index.cjs.js        # CommonJS 格式
├── index.umd.js        # UMD 格式（浏览器）
├── index.umd.min.js    # UMD 压缩版
├── index.d.ts          # TypeScript 类型定义
├── vue.esm.js          # Vue 3 适配器 (ESM)
├── vue.cjs.js          # Vue 3 适配器 (CJS)
├── vue.umd.js          # Vue 3 适配器 (UMD)
└── vue.d.ts            # Vue 3 类型定义
```

### 3. 本地开发

启动开发模式（监听文件变化）：

```bash
npm run dev
```

### 4. 运行测试

```bash
npm test
# 或查看测试覆盖率
npm run test:coverage
```

## 🚀 在其他项目中使用

### 方式1：本地链接（开发时）

```bash
# 在 gantt 目录
cd libraries/gantt
npm link

# 在你的项目中
cd your-project
npm link @ldesign/gantt
```

### 方式2：发布到 npm（生产环境）

```bash
cd libraries/gantt
npm run build:prod
npm publish --access public
```

然后在其他项目中：

```bash
npm install @ldesign/gantt date-fns
```

### 方式3：直接使用文件路径

在你的 `package.json` 中：

```json
{
  "dependencies": {
    "@ldesign/gantt": "file:../../libraries/gantt"
  }
}
```

## 📝 使用示例

### HTML + Script 标签

```html
<!DOCTYPE html>
<html>
<head>
  <title>Gantt Chart</title>
</head>
<body>
  <div id="gantt"></div>
  
  <script type="module">
    import { createGantt } from './node_modules/@ldesign/gantt/dist/index.esm.js';
    
    const gantt = createGantt('#gantt', {
      tasks: [
        {
          id: '1',
          name: '任务1',
          startDate: new Date(),
          endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          progress: 50,
          duration: 7,
        }
      ],
    });
  </script>
</body>
</html>
```

### TypeScript 项目

```typescript
import { createGantt, type GanttConfig, type Task } from '@ldesign/gantt';

const config: GanttConfig = {
  tasks: [/* ... */],
  dependencies: [/* ... */],
  enableCriticalPath: true,
};

const gantt = createGantt('#gantt-container', config);
```

### Vue 3 项目

```typescript
// main.ts
import { createApp } from 'vue';
import { GanttPlugin } from '@ldesign/gantt/vue';
import App from './App.vue';

const app = createApp(App);
app.use(GanttPlugin);
app.mount('#app');
```

```vue
<!-- App.vue -->
<template>
  <GanttChart :config="config" />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { GanttConfig } from '@ldesign/gantt';

const config = ref<GanttConfig>({
  tasks: [/* ... */],
});
</script>
```

## 🔧 开发工具

### Linting

```bash
npm run lint
```

### 格式化代码

```bash
npm run format
```

## 📚 更多资源

- [完整文档](./README.md)
- [示例代码](./examples/)
- [API 参考](./docs/API.md)
- [项目计划](./PROJECT_PLAN.md)

## ❓ 常见问题

### Q: 构建失败怎么办？

A: 确保已安装所有依赖：
```bash
rm -rf node_modules package-lock.json
npm install
```

### Q: TypeScript 类型错误？

A: 确保 `tsconfig.json` 配置正确，并且已构建类型文件：
```bash
npm run build
```

### Q: Vue 组件无法导入？

A: 确保使用正确的导入路径：
```typescript
import { GanttChart } from '@ldesign/gantt/vue';
```

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

