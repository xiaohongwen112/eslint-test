# PowerShell 启动脚本
# 启动 Node.js 版本的 Commit 上报服务器

Write-Host "启动 Commit 上报服务器 (Node.js 版本)..." -ForegroundColor Cyan
Write-Host ""

# 检查 Node.js 是否安装
$nodeVersion = & node --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 未检测到 Node.js 环境！" -ForegroundColor Red
    Write-Host "请先安装 Node.js: https://nodejs.org/" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Node.js 版本: $nodeVersion" -ForegroundColor Green
Write-Host ""

# 检查端口是否被占用
$port = $env:PORT
if (-not $port) {
    $port = "3000"
}

$portInUse = netstat -ano | Select-String ":$port " | Select-String "LISTENING"
if ($portInUse) {
    Write-Host "⚠️  警告: 端口 $port 已被占用" -ForegroundColor Yellow
    Write-Host "请关闭占用该端口的程序，或设置其他端口:" -ForegroundColor Yellow
    Write-Host "   \$env:PORT=3001; node main.js" -ForegroundColor Cyan
    Write-Host ""
    $continue = Read-Host "是否继续？(y/n)"
    if ($continue -ne "y" -and $continue -ne "Y") {
        exit 0
    }
}

# 运行服务器
Write-Host "🚀 正在启动服务器..." -ForegroundColor Green
Write-Host ""

node main.js

