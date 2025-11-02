#!/usr/bin/env node
/**
 * lint-staged 自定义检查脚本
 * 确保 ESLint 错误会真正阻止提交
 */

import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');

// 获取要检查的文件列表（从 lint-staged 传入）
const files = process.argv.slice(2);

if (files.length === 0) {
  process.exit(0);
}

try {
  // 运行 ESLint 检查，不自动修复（因为这是提交前的最后检查）
  const command = `npx eslint --max-warnings 100 --format=pretty ${files.join(' ')}`;

  execSync(command, {
    cwd: projectRoot,
    stdio: 'inherit',
    encoding: 'utf-8',
  });

  // 如果没有错误，退出码为 0
  process.exit(0);
} catch (error) {
  console.error('\n❌ ESLint 检查失败，提交被阻止！');
  console.error('💡 请修复上述错误后重新提交');
  console.error('💡 或者使用 "git commit --no-verify" 跳过检查（不推荐）\n');

  // 有错误，退出码为非0，会阻止提交
  process.exit(1);
}
