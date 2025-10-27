# @ldesign/gantt Monorepo 构建说明

## 项目结构

```
libraries/gantt/
├── packages/                # 核心包
│   ├── core/               # @ldesign/gantt-core - 核心库
│   ├── vue/                # @ldesign/gantt-vue - Vue 3 组件
│   ├── react/              # @ldesign/gantt-react - React 组件
│   └── lit/                # @ldesign/gantt-lit - Lit Web Component
├── examples/               # 示例项目
│   ├── vue-demo/          # Vue 示例
│   ├── react-demo/        # React 示例
│   └── lit-demo/          # Lit 示例
├── pnpm-workspace.yaml    # pnpm workspace 配置
└── package.json           # 根配置
```

## 安装依赖

```bash
# 在项目根目录下
cd libraries/gantt

# 安装所有依赖
pnpm install
```

## 构建包

### 构建所有包（推荐顺序）

```bash
# 1. 构建核心库
pnpm build:core

# 2. 构建 Vue 封装
pnpm build:vue

# 3. 构建 React 封装
pnpm build:react

# 4. 构建 Lit 封装
pnpm build:lit

# 或一次性构建所有包
pnpm build:all
```

### 单独构建某个包

```bash
# 进入包目录
cd packages/core
pnpm build

# 或使用 filter
pnpm --filter @ldesign/gantt-core build
```

## 运行示例

### Vue 示例

```bash
# 方式1：从根目录启动
pnpm demo:vue

# 方式2：进入示例目录
cd examples/vue-demo
pnpm dev
```

访问: http://localhost:3001

### React 示例

```bash
# 方式1：从根目录启动
pnpm demo:react

# 方式2：进入示例目录
cd examples/react-demo
pnpm dev
```

访问: http://localhost:3002

### Lit 示例

```bash
# 方式1：从根目录启动
pnpm demo:lit

# 方式2：进入示例目录
cd examples/lit-demo
pnpm dev
```

访问: http://localhost:3003

## 开发工作流

### 开发模式

```bash
# 同时启动所有包的 watch 模式
pnpm dev

# 启动某个包的 watch 模式
pnpm --filter @ldesign/gantt-core dev
```

### 测试

```bash
# 运行所有测试
pnpm test

# 测试某个包
pnpm --filter @ldesign/gantt-core test
```

### 清理

```bash
# 清理所有构建产物
pnpm clean

# 清理并重新安装
pnpm clean && pnpm install
```

## 发布

```bash
# 构建生产版本
NODE_ENV=production pnpm build:all

# 发布所有包（需要配置 npm 权限）
pnpm --filter @ldesign/gantt-core publish
pnpm --filter @ldesign/gantt-vue publish
pnpm --filter @ldesign/gantt-react publish
pnpm --filter @ldesign/gantt-lit publish
```

## 故障排除

### 问题：构建失败

```bash
# 清理并重新构建
pnpm clean
pnpm install
pnpm build:all
```

### 问题：示例无法启动

```bash
# 确保先构建核心包
pnpm build:core

# 然后构建封装包
pnpm build:vue  # 或 build:react / build:lit

# 再启动示例
pnpm demo:vue
```

### 问题：模块找不到

确保 `pnpm-workspace.yaml` 已正确配置：

```yaml
packages:
  - 'packages/*'
  - 'examples/*'
```

然后重新安装：

```bash
pnpm install
```

## 目录说明

### packages/core
- 核心甘特图库
- 无框架依赖
- 包含所有算法和功能

### packages/vue
- Vue 3 组件封装
- 依赖 @ldesign/gantt-core
- 提供组件和 composable

### packages/react
- React 组件封装
- 依赖 @ldesign/gantt-core
- 提供组件和 hooks

### packages/lit
- Lit Web Component
- 依赖 @ldesign/gantt-core
- 标准 Web Components

### examples/*
- 各框架的示例项目
- 使用 Vite 开发服务器
- 依赖对应的封装包

## 构建产物

每个包的构建产物位于 `dist/` 目录：

```
packages/[package]/dist/
├── index.esm.js       # ESM 格式
├── index.cjs.js       # CommonJS 格式
├── index.d.ts         # TypeScript 类型定义
├── index.d.ts.map     # 类型映射
└── style.css          # 样式文件（如有）
```

---

**注意**: 首次构建建议按照依赖顺序进行: core → vue/react/lit

