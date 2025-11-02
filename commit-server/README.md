# Commit 上报服务器 (Golang)

这是一个用 Golang 编写的服务器，用于接收 Commit 数据上报。

## 功能特性

- ✅ 接收 POST `/getCommit` 请求
- ✅ 解析 JSON 数据并显示详细信息
- ✅ 彩色终端输出（使用 `fatih/color`）
- ✅ 健康检查端点 `/health`
- ✅ 完整的错误处理

## 快速开始

### 1. 安装依赖

```bash
cd commit-server
go mod download
```

### 2. 运行服务器

```bash
go run main.go
```

或者先编译再运行：

```bash
go build -o commit-server main.go
./commit-server
```

### 3. 配置端口

默认端口是 `3000`，可以通过环境变量 `PORT` 修改：

```bash
# Windows
$env:PORT="8080"; go run main.go

# Linux/Mac
PORT=8080 go run main.go
```

## 接收的数据格式

服务器会接收以下 JSON 数据：

```json
{
  "timestamp": "2024-01-01T00:00:00.000Z",
  "projectId": "project-checklist",
  "git": {
    "commitHash": "abc123...",
    "commitMessage": "feat: add feature",
    "author": {
      "name": "张三",
      "email": "zhangsan@example.com"
    },
    "branch": "main",
    "changedFiles": ["src/file.ts"],
    "fileCount": 1
  },
  "ignoreStatus": {
    "src/file.ts": false
  },
  "eslint": {
    "success": true,
    "errorCount": 0,
    "warningCount": 5
  },
  "codeChanges": [
    {
      "filePath": "src/file.ts",
      "diff": "--- a/src/file.ts\n+++ b/src/file.ts\n..."
    }
  ]
}
```

## 测试

### 方式一：使用 Node.js 测试脚本

在项目根目录运行：

```bash
npm run commit:report
```

### 方式二：使用 curl

```bash
curl -X POST http://localhost:3000/getCommit \
  -H "Content-Type: application/json" \
  -d '{
    "timestamp": "2024-01-01T00:00:00.000Z",
    "projectId": "test",
    "git": {
      "commitHash": "abc123",
      "commitMessage": "test commit",
      "author": {
        "name": "Test User",
        "email": "test@example.com"
      },
      "branch": "main",
      "changedFiles": ["test.js"],
      "fileCount": 1
    }
  }'
```

### 方式三：Git Commit

配置环境变量后提交代码：

```bash
# Windows PowerShell
$env:COMMIT_REPORT_API="http://localhost:3000/getCommit"
git add .
git commit -m "test commit"
```

## 输出示例

服务器会在终端中显示：

```
═══════════════════════════════════════════════════════════════════
✅ 收到 Commit 上报数据
═══════════════════════════════════════════════════════════════════

📊 基本信息:
   时间戳: 2024-01-01T00:00:00.000Z
   项目ID: project-checklist

👤 Git 信息:
   提交哈希: abc123...
   提交信息: feat: add feature
   提交人: 张三 <zhangsan@example.com>
   分支: main
   变更文件数: 1
   文件列表:
     - src/pages/ProjectList.tsx

🚫 忽略状态:
   被忽略文件数: 0
   未忽略文件数: 1
   未忽略的文件:
     - src/pages/ProjectList.tsx ✗ 未忽略

🔍 ESLint 信息:
   检查成功: 是
   错误数: 0
   警告数: 5

═══════════════════════════════════════════════════════════════════
```

## 部署

### 编译为可执行文件

```bash
# Windows
go build -o commit-server.exe main.go

# Linux
GOOS=linux GOARCH=amd64 go build -o commit-server main.go

# Mac
GOOS=darwin GOARCH=amd64 go build -o commit-server main.go
```

### 使用 Docker

创建 `Dockerfile`:

```dockerfile
FROM golang:1.21-alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN go build -o commit-server main.go

FROM alpine:latest
RUN apk --no-cache add ca-certificates
WORKDIR /root/
COPY --from=builder /app/commit-server .
EXPOSE 3000
CMD ["./commit-server"]
```

构建和运行：

```bash
docker build -t commit-server .
docker run -p 3000:3000 commit-server
```

## 扩展功能

可以在此基础上添加：

- 数据库存储（MySQL、PostgreSQL、MongoDB）
- 日志文件记录
- 数据统计分析
- Web 界面查看
- 认证和授权
- 数据持久化

## 依赖

- `github.com/fatih/color` - 终端彩色输出

## License

MIT
