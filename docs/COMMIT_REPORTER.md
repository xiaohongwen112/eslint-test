# Commit 数据上报插件

## 功能说明

Commit 数据上报插件会在每次 `git commit` 成功后自动收集以下信息并上报到服务器：

1. **邮箱信息**：提交者的邮箱地址
2. **是否被忽略**：检查每个提交的文件是否被 ESLint 忽略
3. **提交的代码**：提交的代码变更内容（diff）
4. **ESLint 信息**：ESLint 检查结果
5. **提交信息**：提交哈希、提交信息、分支等

## 配置

### 环境变量配置

在项目根目录创建 `.env` 文件，或直接设置环境变量：

```bash
# 上报 API 地址（必填，默认为 http://localhost:3000/getCommit）
COMMIT_REPORT_API=http://localhost:3000/getCommit

# 是否启用上报（默认 true）
COMMIT_REPORT_ENABLED=true

# 项目标识（可选，默认为 project-checklist）
PROJECT_ID=your-project-id

# 是否包含代码内容（默认 true）
INCLUDE_CODE_CONTENT=true
```

### 配置文件

也可以修改 `scripts/commit-reporter.js` 中的 `config` 对象来配置默认值。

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
      "email": "zhangsan@example.com"  // 邮箱信息
    },
    "commitDate": "2024-01-01 00:00:00 +0800",
    "branch": "main",
    "changedFiles": ["src/pages/ProjectList.tsx"],
    "fileCount": 1
  },
  "ignoreStatus": {  // 是否被忽略
    "src/pages/ProjectList.tsx": false,
    "src/test/TestFile1.tsx": true
  },
  "eslint": {
    "success": true,
    "errorCount": 0,
    "warningCount": 5,
    "files": [...]
  },
  "codeChanges": [  // 提交的代码
    {
      "filePath": "src/pages/ProjectList.tsx",
      "diff": "--- a/src/pages/ProjectList.tsx\n+++ b/src/pages/ProjectList.tsx\n..."
    }
  ],
  "environment": {
    "nodeVersion": "v18.0.0",
    "platform": "win32",
    "cwd": "/path/to/project"
  }
}
```

## API 端点要求

上报的 API 端点需要：

- **路径**: `/getCommit`
- **方法**: POST
- **Content-Type**: application/json
- **返回**: 200-299 状态码表示成功

### 示例 API 实现

```javascript
// Express.js 示例
app.post('/getCommit', (req, res) => {
  const {
    git, // Git 信息（包含邮箱）
    ignoreStatus, // 是否被忽略
    codeChanges, // 提交的代码
    eslint, // ESLint 信息
    timestamp,
    projectId,
  } = req.body;

  // 处理数据...
  console.log('提交人邮箱:', git.author.email);
  console.log('忽略状态:', ignoreStatus);
  console.log('代码变更:', codeChanges);

  res.status(200).json({ success: true });
});
```

## 本地备份

如果上报失败，数据会自动保存到 `.commit-reports/` 目录下作为备份。

## 禁用上报

如果不需要上报功能，可以通过以下方式禁用：

1. 设置环境变量：`COMMIT_REPORT_ENABLED=false`
2. 删除或重命名 `.husky/post-commit` 文件
3. 在 `scripts/commit-reporter.js` 中设置 `enabled: false`

## 手动测试

可以手动运行上报脚本进行测试：

```bash
npm run commit:report
```

## 注意事项

1. 上报是异步执行的，不会阻塞 `git commit` 操作
2. 上报失败不会影响提交，只会在控制台显示警告
3. 确保 API 端点可访问且返回正确的状态码
4. 建议将 `.commit-reports/` 目录添加到 `.gitignore`
5. 代码内容（diff）可能包含敏感信息，请确保 API 端点有适当的权限控制
6. 如果提交的文件很多或代码变更很大，建议设置 `INCLUDE_CODE_CONTENT=false` 以提高性能

## 上报字段说明

| 字段               | 说明                         | 示例                                   |
| ------------------ | ---------------------------- | -------------------------------------- |
| `git.author.email` | 提交者邮箱                   | `zhangsan@example.com`                 |
| `ignoreStatus`     | 文件是否被 ESLint 忽略的映射 | `{"src/file.ts": false}`               |
| `codeChanges`      | 代码变更的 diff 内容         | `[{"filePath": "...", "diff": "..."}]` |
| `eslint`           | ESLint 检查结果              | `{errorCount: 0, warningCount: 5}`     |
