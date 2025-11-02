#!/usr/bin/env node
/**
 * 增强的 ESLint 脚本
 * 提供更友好的错误提示和快速定位
 */

import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');

// 清理环境变量，避免冲突
const env = { ...process.env };
delete env.NO_COLOR;
env.FORCE_COLOR = '1';

try {
  // 检查是否存在 ESLint
  if (!existsSync(resolve(projectRoot, 'node_modules', '.bin', 'eslint'))) {
    console.error('❌ ESLint 未安装，请运行 npm install\n');
    process.exit(1);
  }

  // 运行 ESLint 并使用自定义格式化器（带图标和分割线）
  const formatterPath = resolve(projectRoot, 'scripts', 'eslint-formatter-custom.js');
  const command = `npx eslint . --ext ts,tsx --format=${formatterPath} --report-unused-disable-directives --max-warnings 100`;

  try {
    execSync(command, {
      cwd: projectRoot,
      stdio: 'inherit',
      env,
    });
  } catch (error) {
    // 错误信息已经通过格式化器显示，这里只显示额外的帮助信息
    throw error;
  }

  // 如果成功，格式化器会显示成功消息，这里不需要额外输出
  process.exit(0);
} catch (error) {
  // 错误信息已经通过自定义格式化器显示，这里只显示额外的帮助信息
  const colors = {
    reset: '\x1b[0m',
    cyan: '\x1b[36m',
    yellow: '\x1b[33m',
  };
  const separator = '═'.repeat(70);

  console.log(`\n${colors.cyan}${separator}${colors.reset}`);
  console.log(`${colors.cyan}📍 如何定位问题${colors.reset}`);
  console.log(`${colors.cyan}${separator}${colors.reset}\n`);
  console.log(`   🔍 查看上方错误信息中的文件路径（如：src/pages/xxx.tsx）`);
  console.log(`   📊 查看行号和列号（如：Line 10:5）`);
  console.log(`   📂 在 IDE 中打开对应文件，跳转到指定位置`);
  console.log(`   📋 查看错误规则名称（Rule）了解问题详情\n`);

  console.log(`${colors.cyan}${separator}${colors.reset}`);
  console.log(`${colors.cyan}💻 VS Code 快速定位${colors.reset}`);
  console.log(`${colors.cyan}${separator}${colors.reset}\n`);
  console.log(`   🔗 点击错误信息中的文件路径可直接打开文件`);
  console.log(`   ⚡ 使用 Ctrl+Click (Cmd+Click) 跳转到错误位置`);
  console.log(`   🔌 安装 ESLint 扩展可获得实时错误提示\n`);

  process.exit(1);
}
