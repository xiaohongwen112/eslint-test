# Commit 上报服务器 (Node.js 版本)

这是 Go 语言版本的 Node.js 重构版本，功能完全相同，但使用 Node.js 实现。

## 功能特点

- ✅ 接收 Commit 上报数据
- ✅ 解析并显示 JSON 数据
- ✅ 彩色终端输出
- ✅ 健康检查端点
- ✅ 错误处理
- ✅ 优雅关闭

## 快速开始

### 安装

无需安装额外依赖，Node.js 内置模块即可运行。

### 运行

```bash
# 方式一：直接运行
node main.js

# 方式二：使用 npm scripts
npm start

# 方式三：开发模式（自动重启）
npm run dev
```

### 配置端口

默认端口为 `3000`，可通过环境变量 `PORT` 修改：

```bash
# Windows PowerShell
$env:PORT=3001; node main.js

# Windows CMD
set PORT=3001 && node main.js

# Linux/Mac
PORT=3001 node main.js
```

## API 端点

### POST /getCommit

接收 Commit 上报数据。

**请求体示例：**

```json
{
  "timestamp": "2024-01-01T00:00:00.000Z",
  "projectId": "project-checklist",
  "git": {
    "commitHash": "abc123",
    "commitMessage": "feat: add new feature",
    "author": {
      "name": "John Doe",
      "email": "john@example.com"
    },
    "branch": "main",
    "changedFiles": ["src/index.ts"],
    "fileCount": 1
  },
  "ignoreStatus": {
    "src/test.ts": true,
    "src/index.ts": false
  },
  "eslint": {
    "success": true,
    "errorCount": 0,
    "warningCount": 1,
    "files": []
  },
  "codeChanges": [
    {
      "filePath": "src/index.ts",
      "diff": "+ new code\n- old code"
    }
  ],
  "environment": {
    "nodeVersion": "v18.0.0",
    "platform": "win32",
    "projectRoot": "/path/to/project"
  }
}
```

**响应：**

```json
{
  "success": true,
  "message": "数据接收成功",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### GET /health

健康检查端点。

**响应：**

```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 输出示例

服务器会以彩色格式显示接收到的数据：

```
═══════════════════════════════════════════════════════════════════
✅ 收到 Commit 上报数据
═══════════════════════════════════════════════════════════════════

📊 基本信息:
   时间戳: 2024-01-01T00:00:00.000Z
   项目ID: project-checklist

👤 Git 信息:
   提交哈希: abc123
   提交信息: feat: add new feature
   提交人: John Doe <john@example.com>
   分支: main
   变更文件数: 1
   文件列表:
     - src/index.ts

🚫 忽略状态:
   被忽略文件数: 1
   未忽略文件数: 1
   被忽略的文件:
     - src/test.ts ✓ 被忽略
   未忽略的文件:
     - src/index.ts ✗ 未忽略

🔍 ESLint 信息:
   检查成功: 是
   错误数: 0
   警告数: 1

💻 代码变更:
   变更文件数: 1

   1. src/index.ts
      + new code
      - old code

🌍 环境信息:
   Node 版本: v18.0.0
   平台: win32
   工作目录: /path/to/project

═══════════════════════════════════════════════════════════════════
```

## 与 Go 版本的对比

| 特性       | Go 版本        | Node.js 版本   |
| ---------- | -------------- | -------------- |
| 启动速度   | ⚡ 极快        | ✅ 快          |
| 内存占用   | 💚 极低        | ✅ 低          |
| 依赖管理   | Go modules     | 无（内置模块） |
| 彩色输出   | ✅ fatih/color | ✅ ANSI 代码   |
| 功能完整性 | ✅ 完整        | ✅ 完整        |
| 跨平台     | ✅ 是          | ✅ 是          |

## 测试

### 使用项目中的测试脚本

在项目根目录运行：

```bash
npm run commit:report
```

### 使用 curl 测试

```bash
curl -X POST http://localhost:3000/getCommit \
  -H "Content-Type: application/json" \
  -d '{
    "timestamp": "2024-01-01T00:00:00.000Z",
    "projectId": "test",
    "git": {
      "commitHash": "test123",
      "commitMessage": "test commit",
      "author": {
        "name": "Test User",
        "email": "test@example.com"
      },
      "branch": "main",
      "changedFiles": [],
      "fileCount": 0
    }
  }'
```

## 注意事项

- 确保端口 3000 未被占用
- 服务器会持续运行，按 `Ctrl+C` 停止
- 支持跨域请求（CORS）
- 错误会显示在控制台

## 与主项目集成

在项目根目录的 `.husky/post-commit` 中，上报脚本会默认向 `http://localhost:3000/getCommit` 发送数据。

可以通过环境变量修改：

```bash
# 修改上报地址
export COMMIT_REPORT_API=http://localhost:3001/getCommit
```

## 许可证

MIT
