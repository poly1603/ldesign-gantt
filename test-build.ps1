# 测试构建脚本
$builderBin = "E:\ldesign\ldesign\tools\builder\bin\cli.js"

Write-Host "Testing gantt-core build..." -ForegroundColor Cyan

Set-Location "packages\core"

Write-Host "Running: node $builderBin build" -ForegroundColor Gray
node $builderBin build

if (Test-Path "es\index.js") {
    Write-Host "`n✅ Build successful! Output:" -ForegroundColor Green
    Write-Host "`nES modules:" -ForegroundColor Cyan
    Get-ChildItem es | Select-Object Name, Length | Format-Table
    Write-Host "CJS modules:" -ForegroundColor Cyan
    Get-ChildItem lib | Select-Object Name, Length | Format-Table
} else {
    Write-Host "`n❌ Build failed - no output" -ForegroundColor Red
}