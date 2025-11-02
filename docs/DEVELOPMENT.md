# 开发指南

本文档说明如何在开发过程中使用代码校验和格式化工具。

## Git Hooks（提交时自动检查）

项目使用 **Husky** 和 **lint-staged** 配置了 Git pre-commit hook，在每次 `git commit` 时自动执行代码检查。

### 工作原理

当执行 `git commit` 时：

1. **触发 pre-commit hook**：Husky 拦截 commit 操作
2. **运行 lint-staged**：只检查 git 暂存区的文件（`.ts`, `.tsx`, `.js`, `.jsx`, `.json`, `.css`, `.scss`, `.md`）
3. **自动修复**：
   - 对 TypeScript/TSX 文件运行 ESLint 自动修复
   - 对所有匹配文件运行 Prettier 格式化
4. **阻止提交**：如果 ESLint 检查失败且无法自动修复，提交会被阻止

### 配置文件

- **Husky hook**: `.husky/pre-commit`
- **lint-staged 配置**: `.lintstagedrc.json`

### 使用示例

```bash
# 正常提交（会自动检查）
git add src/pages/ProjectDetail.tsx
git commit -m "feat: add new feature"
# ✅ 如果代码通过检查，提交成功
# ❌ 如果代码有问题，提交被阻止，需要先修复
```

### 跳过检查（不推荐）

仅在紧急情况下可以跳过：

```bash
git commit --no-verify -m "紧急修复"
```

**⚠️ 警告**：跳过检查可能导致不规范的代码进入仓库，请谨慎使用。

### 常见问题

#### 1. 提交时检查太慢

lint-staged 已经配置为只检查暂存的文件，如果仍然很慢：

- 确保只暂存必要的文件
- 检查 ESLint 配置是否过于严格

#### 2. 某些文件不想检查

在 `.lintstagedrc.json` 中可以调整匹配规则，或者在 `.eslintignore` 中忽略特定文件。

#### 3. Hook 没有生效

- 确保已运行 `npm install`（会自动运行 `prepare` 脚本初始化 husky）
- 检查 `.husky/pre-commit` 文件是否存在且有执行权限
- 确保项目已初始化 git 仓库（`git init`）

## 代码校验工具

项目集成了 **ESLint** 和 **Prettier** 来保证代码质量和格式一致性。

### ESLint

ESLint 用于检查代码质量和潜在问题。

#### 运行 ESLint

```bash
# 检查代码问题（推荐，美化输出）
npm run lint

# 简单输出（无美化）
npm run lint:simple

# 自动修复可修复的问题
npm run lint:fix

# 详细输出（包含代码片段）
npm run lint:verbose
```

#### 美化的错误提示

`npm run lint` 使用了增强脚本（`scripts/lint-with-location.js`），提供：

1. **彩色输出**：
   - ✅ 绿色：成功通过
   - ❌ 红色：错误
   - ⚠️ 黄色：警告
   - 📍 蓝色：提示信息

2. **快速定位**：
   - 清晰的文件路径（相对于项目根目录）
   - 精确的行号和列号
   - 错误规则名称（便于查阅文档）

3. **修复建议**：
   - 自动提供修复命令
   - 说明如何使用不同模式查看错误
   - IDE 快速定位技巧

#### 错误输出示例

**成功时：**

```
✅ ESLint 检查通过！代码质量良好。
```

**失败时：**

```
❌ ESLint 检查失败
═══════════════════════════════════════════════════════════

💡 快速修复：
   📝 运行 npm run lint:fix     → 自动修复可修复的问题
   🎨 运行 npm run format      → 格式化代码
   📖 运行 npm run lint:verbose → 查看详细错误信息（包含代码片段）

📍 如何定位问题：
   1. 查看上方错误信息中的文件路径（如：src/pages/xxx.tsx）
   2. 查看行号和列号（如：at src/xxx.tsx:10:5）
   3. 在 IDE 中打开对应文件，跳转到指定位置
   4. 查看错误规则名称（括号中的规则ID）了解问题详情

💻 VS Code 快速定位：
   - 点击错误信息中的文件路径可直接打开文件
   - 使用 Ctrl+Click (Cmd+Click) 跳转到错误位置
   - 安装 ESLint 扩展可获得实时错误提示
```

#### 配置说明

- 配置文件：`eslint.config.js`
- 使用 TypeScript ESLint 插件
- 支持 React 和 React Hooks 规则
- 集成 Prettier 规则

### Prettier

Prettier 用于自动格式化代码。

#### 运行 Prettier

```bash
# 格式化所有代码
npm run format

# 检查代码格式（不修改）
npm run format:check
```

#### 配置说明

- 配置文件：`.prettierrc`
- 忽略文件：`.prettierignore`
- 默认配置：
  - 使用单引号
  - 行宽 100 字符
  - 2 空格缩进
  - 使用分号
  - LF 换行符

## 开发工作流

### 推荐工作流

1. **开发中**：IDE 会自动提示 ESLint 问题，建议启用保存时自动格式化
2. **提交时**（推荐）：
   ```bash
   git add .
   git commit -m "feat: your message"
   # ✅ Git hook 会自动：
   #    - 格式化代码（Prettier）
   #    - 修复 ESLint 问题
   #    - 检查并阻止提交（如果有错误）
   ```
3. **提交前手动检查**（可选）：
   ```bash
   npm run format      # 格式化代码
   npm run lint:fix    # 修复可修复的 ESLint 问题
   npm run lint        # 检查是否还有问题
   ```

**注意**：如果已配置 Git hooks，步骤 3 是可选的，因为 hooks 会自动处理。

### IDE 集成

#### VS Code（已配置）

项目已包含 VS Code 工作区配置（`.vscode/settings.json` 和 `.vscode/extensions.json`）。

**自动安装扩展：**
VS Code 会提示安装推荐扩展，或手动安装：

- ESLint (dbaeumer.vscode-eslint)
- Prettier - Code formatter (esbenp.prettier-vscode)

**已配置的功能：**

✅ **实时错误提示**：

- 编辑时立即显示 ESLint 错误
- 错误用红色波浪线标记
- 警告用黄色波浪线标记

✅ **快速定位**：

- 点击错误信息直接跳转到问题位置
- 鼠标悬停查看错误详情
- 状态栏显示当前文件的问题数量

✅ **自动修复**：

- 保存时自动修复 ESLint 问题
- 保存时自动格式化代码
- 可通过命令面板手动触发修复

✅ **问题面板**：

- 使用 `Ctrl+Shift+M` (Cmd+Shift+M) 打开问题面板
- 查看所有文件的错误和警告
- 双击错误快速跳转

**自定义配置：**
如果需要修改配置，编辑 `.vscode/settings.json` 文件。

#### WebStorm / IntelliJ IDEA

1. 启用 ESLint：Settings → Languages & Frameworks → JavaScript → Code Quality Tools → ESLint
2. 启用 Prettier：Settings → Languages & Frameworks → JavaScript → Prettier
3. 配置保存时自动格式化

## 常见问题

### ESLint 警告太多

如果有很多警告，可以先运行：

```bash
npm run format
npm run lint:fix
```

### Prettier 和 ESLint 冲突

项目已配置 `eslint-config-prettier` 来避免冲突。如果仍有问题，确保：

1. 使用最新的配置文件
2. 运行 `npm run format` 后再运行 `npm run lint`

### 忽略特定文件

在 `eslint.config.js` 的 `ignores` 数组中添加要忽略的文件路径。

### 禁用特定规则

在代码中使用注释：

```typescript
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const data: any = {};
```

## 其他脚本

### 类型检查

```bash
npm run type-check
```

检查 TypeScript 类型错误，不生成文件。

## 持续集成

在 CI/CD 流程中，可以添加：

```yaml
- run: npm run format:check
- run: npm run lint
- run: npm run type-check
- run: npm run build
```

这样可以确保代码质量。
