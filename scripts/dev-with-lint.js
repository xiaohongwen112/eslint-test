#!/usr/bin/env node
/**
 * 开发模式下的增强 ESLint 显示脚本
 * 在开发服务器运行的同时显示美化的 ESLint 错误
 */

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');

// 启动 webpack 开发服务器
const webpackDev = spawn('npm', ['run', 'dev'], {
  cwd: projectRoot,
  stdio: 'inherit',
  shell: true,
});

// 启动 ESLint watch 模式（美化输出）
const eslintWatch = spawn(
  'npx',
  ['eslint', '.', '--ext', 'ts,tsx', '--format', 'pretty', '--watch', '--max-warnings', '100'],
  {
    cwd: projectRoot,
    stdio: 'inherit',
    shell: true,
  }
);

// 处理退出
process.on('SIGINT', () => {
  webpackDev.kill();
  eslintWatch.kill();
  process.exit(0);
});

process.on('SIGTERM', () => {
  webpackDev.kill();
  eslintWatch.kill();
  process.exit(0);
});

webpackDev.on('exit', (code) => {
  eslintWatch.kill();
  process.exit(code || 0);
});

eslintWatch.on('exit', (code) => {
  webpackDev.kill();
  process.exit(code || 0);
});
