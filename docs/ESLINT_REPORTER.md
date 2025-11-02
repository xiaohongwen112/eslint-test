# ESLint 数据上报插件

## 功能说明

ESLint 上报插件会在每次 git commit 成功后自动收集以下信息并上报到服务器：

1. **提交人信息**：提交者姓名、邮箱、提交时间、分支信息等
2. **ESLint 检查结果**：错误数量、警告数量、具体错误信息等
3. **忽略文件配置**：`.eslintignore`、`.gitignore` 和 ESLint 配置中的忽略规则

## 配置

### 环境变量配置

在项目根目录创建 `.env` 文件，或直接设置环境变量：

```bash
# 上报 API 地址（必填）
ESLINT_REPORT_API=https://your-api-endpoint.com/api/eslint/report

# 是否启用上报（默认 true）
ESLINT_REPORT_ENABLED=true

# 项目标识（可选，默认为 project-checklist）
PROJECT_ID=your-project-id
```

### 配置文件

也可以修改 `scripts/eslint-reporter.js` 中的 `config` 对象来配置默认值。

## 上报数据结构

上报的数据格式如下：

```json
{
  "timestamp": "2024-01-01T00:00:00.000Z",
  "projectId": "project-checklist",
  "git": {
    "commitHash": "abc123...",
    "commitMessage": "feat: add new feature",
    "author": {
      "name": "张三",
      "email": "zhangsan@example.com"
    },
    "commitDate": "2024-01-01 00:00:00 +0800",
    "branch": "main",
    "changedFiles": ["src/pages/ProjectList.tsx"],
    "fileCount": 1
  },
  "eslint": {
    "success": true,
    "totalFiles": 10,
    "filesWithIssues": 2,
    "errorCount": 3,
    "warningCount": 10,
    "files": [
      {
        "filePath": "src/pages/ProjectList.tsx",
        "errorCount": 1,
        "warningCount": 5,
        "messages": [
          {
            "line": 25,
            "column": 10,
            "ruleId": "no-var",
            "message": "Unexpected var, use let or const instead.",
            "severity": "error"
          }
        ]
      }
    ]
  },
  "ignoreFiles": {
    "eslintIgnore": ["dist/", "node_modules/"],
    "gitIgnore": ["node_modules/", ".env"],
    "eslintConfigIgnores": ["dist", "*.config.js"]
  },
  "environment": {
    "nodeVersion": "v18.0.0",
    "platform": "win32",
    "cwd": "/path/to/project"
  }
}
```

## API 端点要求

上报的 API 端点需要：

- **方法**: POST
- **Content-Type**: application/json
- **返回**: 200-299 状态码表示成功

## 本地备份

如果上报失败，数据会自动保存到 `.eslint-reports/` 目录下作为备份。

## 禁用上报

如果不需要上报功能，可以通过以下方式禁用：

1. 设置环境变量：`ESLINT_REPORT_ENABLED=false`
2. 删除或重命名 `.husky/post-commit` 文件
3. 在 `scripts/eslint-reporter.js` 中设置 `enabled: false`

## 注意事项

1. 上报是异步执行的，不会阻塞 git commit 操作
2. 上报失败不会影响提交，只会在控制台显示警告
3. 确保 API 端点可访问且返回正确的状态码
4. 建议将 `.eslint-reports/` 目录添加到 `.gitignore`
