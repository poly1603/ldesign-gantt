# @ldesign/gantt 快速启动指南

## 🚀 快速开始（3 步）

### 步骤 1: 构建核心库

```bash
cd libraries/gantt/packages/core
pnpm install
pnpm build
```

### 步骤 2: 构建框架封装（选择一个）

#### Vue

```bash
cd libraries/gantt/packages/vue
pnpm install
pnpm build
```

#### React

```bash
cd libraries/gantt/packages/react
pnpm install
pnpm build
```

#### Lit

```bash
cd libraries/gantt/packages/lit
pnpm install
pnpm build
```

### 步骤 3: 运行示例

#### Vue 示例

```bash
cd libraries/gantt/examples/vue-demo
pnpm install
pnpm dev
```

打开 http://localhost:3001

#### React 示例

```bash
cd libraries/gantt/examples/react-demo
pnpm install
pnpm dev
```

打开 http://localhost:3002

#### Lit 示例

```bash
cd libraries/gantt/examples/lit-demo
pnpm install
pnpm dev
```

打开 http://localhost:3003

## 🔧 故障排查

### 问题：找不到 @ldesign/gantt-core

**解决方案**: 确保先构建 core 包

```bash
cd libraries/gantt/packages/core
pnpm build
```

### 问题：pnpm install 失败

**解决方案**: 如果遇到 workspace 依赖问题，手动安装每个包：

```bash
# 进入每个包目录单独安装
cd libraries/gantt/packages/core
pnpm install --ignore-workspace

cd ../vue
pnpm install --ignore-workspace

# ... 依此类推
```

### 问题：示例无法启动

**解决方案**: 确保已构建依赖的包

```bash
# 示例依赖链
vue-demo → @ldesign/gantt-vue → @ldesign/gantt-core

# 所以需要先构建
pnpm --filter @ldesign/gantt-core build
pnpm --filter @ldesign/gantt-vue build
```

## ⚡ 一键脚本（推荐）

创建一个快速构建脚本 `build-all.ps1`:

```powershell
# 设置位置
Set-Location "libraries/gantt"

# 构建 core
Write-Host "🔨 构建 core..." -ForegroundColor Cyan
Set-Location "packages/core"
pnpm install
pnpm build

# 构建 vue
Write-Host "🔨 构建 vue..." -ForegroundColor Cyan
Set-Location "../vue"
pnpm install
pnpm build

# 构建 react
Write-Host "🔨 构建 react..." -ForegroundColor Cyan
Set-Location "../react"
pnpm install
pnpm build

# 构建 lit
Write-Host "🔨 构建 lit..." -ForegroundColor Cyan
Set-Location "../lit"
pnpm install
pnpm build

Write-Host "✅ 所有包构建完成！" -ForegroundColor Green
```

使用：

```bash
pwsh ./libraries/gantt/build-all.ps1
```

## 📚 使用示例

### 在你的项目中使用

#### Vue 项目

```bash
npm install @ldesign/gantt-vue
```

```vue
<template>
  <GanttChart :tasks="tasks" />
</template>

<script setup>
import { GanttChart } from '@ldesign/gantt-vue';
</script>
```

#### React 项目

```bash
npm install @ldesign/gantt-react
```

```jsx
import { GanttChart } from '@ldesign/gantt-react';

function App() {
  return <GanttChart tasks={tasks} />;
}
```

#### 原生 JS / Lit

```bash
npm install @ldesign/gantt-lit
```

```html
<script type="module">
  import '@ldesign/gantt-lit';
</script>

<ldesign-gantt></ldesign-gantt>
```

## 🎯 下一步

1. ✅ 结构创建完成
2. ⏳ 手动构建每个包
3. ⏳ 测试示例运行
4. ⏳ 验证功能完整性
5. ⏳ 发布到 npm

---

**状态**: 结构设置完成，等待手动构建测试

