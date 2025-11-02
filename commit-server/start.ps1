# PowerShell 启动脚本
# 检查 Go 是否安装，如果未安装则提示

Write-Host "检查 Go 环境..." -ForegroundColor Cyan

# 检查 Go 是否安装
$goVersion = & go version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "`n❌ 未检测到 Go 环境！" -ForegroundColor Red
    Write-Host "`n请选择以下方式之一：" -ForegroundColor Yellow
    Write-Host "1. 安装 Go：" -ForegroundColor Green
    Write-Host "   访问 https://go.dev/dl/ 下载并安装" -ForegroundColor Gray
    Write-Host "   详细说明请查看 INSTALL.md" -ForegroundColor Gray
    Write-Host "`n2. 使用 Node.js 服务器（无需安装 Go）：" -ForegroundColor Green
    Write-Host "   在项目根目录运行: npm run test:commit-server" -ForegroundColor Cyan
    Write-Host ""
    exit 1
}

Write-Host "✅ Go 已安装: $goVersion" -ForegroundColor Green
Write-Host "`n开始运行服务器..." -ForegroundColor Cyan
Write-Host ""

# 运行服务器
go run main.go

