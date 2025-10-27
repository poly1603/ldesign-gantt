param()

Write-Host "Building @ldesign/gantt packages..." -ForegroundColor Cyan

$root = $PSScriptRoot

# Build core
Write-Host "[1/4] Building core..." -ForegroundColor Yellow
Set-Location "$root\packages\core"
node "$root\..\..\tools\builder\bin\cli.js" build
if ($LASTEXITCODE -ne 0) { exit 1 }
Write-Host "Core OK" -ForegroundColor Green

# Build vue
Write-Host "[2/4] Building vue..." -ForegroundColor Yellow
Set-Location "$root\packages\vue"
node "$root\..\..\tools\builder\bin\cli.js" build
if ($LASTEXITCODE -ne 0) { exit 1 }
Write-Host "Vue OK" -ForegroundColor Green

# Build react
Write-Host "[3/4] Building react..." -ForegroundColor Yellow
Set-Location "$root\packages\react"
node "$root\..\..\tools\builder\bin\cli.js" build
if ($LASTEXITCODE -ne 0) { exit 1 }
Write-Host "React OK" -ForegroundColor Green

# Build lit
Write-Host "[4/4] Building lit..." -ForegroundColor Yellow
Set-Location "$root\packages\lit"
node "$root\..\..\tools\builder\bin\cli.js" build
if ($LASTEXITCODE -ne 0) { exit 1 }
Write-Host "Lit OK" -ForegroundColor Green

Write-Host ""
Write-Host "All packages built successfully!" -ForegroundColor Green
