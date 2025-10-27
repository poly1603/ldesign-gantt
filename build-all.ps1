# @ldesign/gantt Monorepo 一键构建脚本

Write-Host "🚀 开始构建 @ldesign/gantt monorepo" -ForegroundColor Cyan
Write-Host ""

$ErrorActionPreference = "Stop"
$originalLocation = Get-Location
$ganttRoot = $PSScriptRoot

try {
    # 1. 确保 builder 已构建
    Write-Host "🔧 检查 ldesign-builder..." -ForegroundColor Yellow
    Set-Location "$ganttRoot\..\..\tools\builder"
    
    if (!(Test-Path "dist")) {
        Write-Host "📦 构建 ldesign-builder..." -ForegroundColor Yellow
        pnpm install
        pnpm build
    } else {
        Write-Host "✅ ldesign-builder 已就绪" -ForegroundColor Green
    }
    Write-Host ""
    
    # 2. 构建 core
    Write-Host "📦 [1/4] 构建 @ldesign/gantt-core..." -ForegroundColor Yellow
    Set-Location "$ganttRoot\packages\core"
    
    if (!(Test-Path "node_modules")) {
        pnpm install
    }
    
    & node "$ganttRoot\..\..\tools\builder\dist\cli\index.js" build
    
    if (Test-Path "es\index.js") {
        Write-Host "✅ Core 构建成功" -ForegroundColor Green
    } else {
        throw "Core 构建失败"
    }
    Write-Host ""
    
    # 3. 构建 vue
    Write-Host "📦 [2/4] 构建 @ldesign/gantt-vue..." -ForegroundColor Yellow
    Set-Location "$ganttRoot\packages\vue"
    
    if (!(Test-Path "node_modules")) {
        pnpm install
    }
    
    & node "$ganttRoot\..\..\tools\builder\dist\cli\index.js" build
    
    if (Test-Path "es\index.js") {
        Write-Host "✅ Vue 构建成功" -ForegroundColor Green
    } else {
        throw "Vue 构建失败"
    }
    Write-Host ""
    
    # 4. 构建 react
    Write-Host "📦 [3/4] 构建 @ldesign/gantt-react..." -ForegroundColor Yellow
    Set-Location "$ganttRoot\packages\react"
    
    if (!(Test-Path "node_modules")) {
        pnpm install
    }
    
    & node "$ganttRoot\..\..\tools\builder\dist\cli\index.js" build
    
    if (Test-Path "es\index.js") {
        Write-Host "✅ React 构建成功" -ForegroundColor Green
    } else {
        throw "React 构建失败"
    }
    Write-Host ""
    
    # 5. 构建 lit
    Write-Host "📦 [4/4] 构建 @ldesign/gantt-lit..." -ForegroundColor Yellow
    Set-Location "$ganttRoot\packages\lit"
    
    if (!(Test-Path "node_modules")) {
        pnpm install
    }
    
    & node "$ganttRoot\..\..\tools\builder\dist\cli\index.js" build
    
    if (Test-Path "es\index.js") {
        Write-Host "✅ Lit 构建成功" -ForegroundColor Green
    } else {
        throw "Lit 构建失败"
    }
    Write-Host ""
    
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "🎉 所有包构建成功！" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "下一步 - 运行示例:" -ForegroundColor Cyan
    Write-Host "  Vue:   cd examples\vue-demo && pnpm dev" -ForegroundColor White
    Write-Host "  React: cd examples\react-demo && pnpm dev" -ForegroundColor White
    Write-Host "  Lit:   cd examples\lit-demo && pnpm dev" -ForegroundColor White
    Write-Host ""
    
} catch {
    Write-Host ""
    Write-Host "❌ 构建失败: $_" -ForegroundColor Red
    Write-Host ""
    exit 1
} finally {
    Set-Location $originalLocation
}