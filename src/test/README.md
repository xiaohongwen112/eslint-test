# 测试文件说明

此目录包含用于测试 ESLint 错误提示的测试文件。

## 文件列表

### TestFile1.tsx

包含以下类型的错误：

- ❌ 未使用的导入 (`useEffect`)
- ❌ 未使用的变量 (`unusedVariable`)
- ⚠️ 使用 `any` 类型
- ❌ 未使用的函数参数 (`unusedParam`)
- ❌ React Hooks 规则违反（在条件语句中调用 `useState`）
- ⚠️ 格式问题（换行符、分号等）

### TestFile2.tsx

包含以下类型的错误：

- ⚠️ 使用 `any` 类型
- ❌ 未使用的变量 (`tempData`, `emptyFunction`)
- ❌ 使用 `var`（应使用 `let` 或 `const`）
- ❌ 条件判断中使用赋值 (`isValid = true`)
- ⚠️ 格式问题（缩进、空格等）

## 用途

这些文件用于：

1. ✅ 测试 ESLint 配置是否正确工作
2. ✅ 展示美化的错误提示效果
3. ✅ 演示快速定位功能
4. ✅ 验证自动修复功能

## 运行测试

```bash
# 查看错误（美化输出）
npm run lint

# 查看详细错误（包含代码片段）
npm run lint:verbose

# 自动修复可修复的问题
npm run lint:fix

# 格式化代码
npm run format
```

## 预期结果

运行 `npm run lint` 时应该看到：

- 📍 彩色错误提示
- 📍 清晰的文件路径和行号
- 📍 友好的修复建议
- 📍 快速定位指引

## 注意事项

⚠️ **这些是测试文件，不应提交到生产代码库。**

如果需要保留这些文件用于演示，建议：

1. 将 `src/test/` 目录添加到 `.gitignore`
2. 或者在提交前删除这些文件
