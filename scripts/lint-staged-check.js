#!/usr/bin/env node
/**
 * lint-staged 自定义检查脚本
 * 确保 ESLint 错误会真正阻止提交
 * 提供美化的错误输出界面
 */

import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { readFileSync, existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');

// ANSI 颜色代码
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
};

// 分隔线
const separator = '═'.repeat(70);
const thinSeparator = '─'.repeat(70);
const boxTop = '╔' + '═'.repeat(68) + '╗';
const boxBottom = '╚' + '═'.repeat(68) + '╝';

// 显示美化的错误提示
function showErrorHeader() {
  console.error(`\n${colors.red}${boxTop}${colors.reset}`);
  console.error(
    `${colors.red}║${colors.reset} ${colors.bright}${colors.red}🚫 提交被阻止：ESLint 检查失败${colors.reset} ${' '.repeat(37)} ${colors.red}║${colors.reset}`
  );
  console.error(`${colors.red}${boxBottom}${colors.reset}\n`);
}

function showErrorFooter() {
  console.error(`\n${colors.cyan}${separator}${colors.reset}`);
  console.error(`${colors.bright}${colors.cyan}💡 修复建议${colors.reset}`);
  console.error(`${colors.cyan}${separator}${colors.reset}\n`);
  console.error(
    `   ${colors.yellow}📝${colors.reset} npm run lint:fix     ${colors.gray}→${colors.reset} 自动修复可修复的问题`
  );
  console.error(
    `   ${colors.yellow}🎨${colors.reset} npm run format      ${colors.gray}→${colors.reset} 格式化代码`
  );
  console.error(
    `   ${colors.yellow}📖${colors.reset} npm run lint:verbose ${colors.gray}→${colors.reset} 查看详细错误信息\n`
  );
  console.error(`${colors.red}${separator}${colors.reset}`);
  console.error(`${colors.bright}${colors.red}⚠️  重要提示${colors.reset}`);
  console.error(`${colors.red}${separator}${colors.reset}\n`);
  console.error(`   ${colors.yellow}🔧${colors.reset} 请修复上述错误后重新提交`);
  console.error(
    `   ${colors.yellow}⚠️${colors.reset} 使用 ${colors.gray}git commit --no-verify${colors.reset} 跳过检查（${colors.red}不推荐${colors.reset}）\n`
  );
}

// 获取要检查的文件列表（从 lint-staged 传入）
const files = process.argv.slice(2);

if (files.length === 0) {
  process.exit(0);
}

try {
  // 先使用自定义格式化器运行检查
  const formatterPath = resolve(projectRoot, 'scripts', 'eslint-formatter-custom.js');

  // 运行 ESLint 检查，使用自定义格式化器
  const command = `npx eslint --max-warnings 100 --format=${formatterPath} ${files.join(' ')}`;

  execSync(command, {
    cwd: projectRoot,
    stdio: 'inherit',
    encoding: 'utf-8',
    env: {
      ...process.env,
      FORCE_COLOR: '1',
      NO_COLOR: undefined,
    },
  });

  // 如果没有错误，显示成功提示
  console.log(`\n${colors.green}${separator}${colors.reset}`);
  console.log(`${colors.bright}${colors.green}✅ ESLint 检查通过，可以提交${colors.reset}`);
  console.log(`${colors.green}${separator}${colors.reset}\n`);

  process.exit(0);
} catch (error) {
  // 显示美化的错误提示
  showErrorHeader();

  // 错误信息已经通过格式化器显示，这里显示帮助信息
  showErrorFooter();

  // 有错误，退出码为非0，会阻止提交
  process.exit(1);
}
