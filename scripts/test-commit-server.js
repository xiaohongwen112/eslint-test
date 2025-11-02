#!/usr/bin/env node
/**
 * 测试服务器 - 用于接收 Commit 上报数据
 * 启动后会监听 /getCommit 接口，接收并显示上报的数据
 */

import http from 'http';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = process.env.PORT || 3000;

// ANSI 颜色代码
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
};

const server = http.createServer((req, res) => {
  // 只处理 POST /getCommit 请求
  if (req.method === 'POST' && req.url === '/getCommit') {
    let body = '';

    req.on('data', (chunk) => {
      body += chunk.toString();
    });

    req.on('end', () => {
      try {
        const data = JSON.parse(body);

        // 显示接收到的数据
        console.log(`\n${colors.cyan}${'═'.repeat(70)}${colors.reset}`);
        console.log(`${colors.green}✅ 收到 Commit 上报数据${colors.reset}`);
        console.log(`${colors.cyan}${'═'.repeat(70)}${colors.reset}\n`);

        console.log(`${colors.blue}📊 基本信息:${colors.reset}`);
        console.log(`   时间戳: ${data.timestamp}`);
        console.log(`   项目ID: ${data.projectId}\n`);

        if (data.git) {
          console.log(`${colors.blue}👤 Git 信息:${colors.reset}`);
          console.log(`   提交哈希: ${data.git.commitHash}`);
          console.log(`   提交信息: ${data.git.commitMessage}`);
          console.log(
            `   提交人: ${data.git.author.name} <${colors.yellow}${data.git.author.email}${colors.reset}>`
          );
          console.log(`   分支: ${data.git.branch}`);
          console.log(`   变更文件数: ${data.git.fileCount}`);
          if (data.git.changedFiles && data.git.changedFiles.length > 0) {
            console.log(`   文件列表:`);
            data.git.changedFiles.forEach((file) => {
              console.log(`     - ${file}`);
            });
          }
          console.log('');
        }

        if (data.ignoreStatus) {
          console.log(`${colors.blue}🚫 忽略状态:${colors.reset}`);
          const ignoredFiles = Object.entries(data.ignoreStatus).filter(([, ignored]) => ignored);
          const notIgnoredFiles = Object.entries(data.ignoreStatus).filter(
            ([, ignored]) => !ignored
          );
          console.log(`   被忽略文件数: ${ignoredFiles.length}`);
          console.log(`   未忽略文件数: ${notIgnoredFiles.length}`);
          if (ignoredFiles.length > 0) {
            console.log(`   被忽略的文件:`);
            ignoredFiles.forEach(([file]) => {
              console.log(`     - ${colors.yellow}${file}${colors.reset} ✓ 被忽略`);
            });
          }
          if (notIgnoredFiles.length > 0) {
            console.log(`   未忽略的文件:`);
            notIgnoredFiles.forEach(([file]) => {
              console.log(`     - ${colors.green}${file}${colors.reset} ✗ 未忽略`);
            });
          }
          console.log('');
        }

        if (data.eslint) {
          console.log(`${colors.blue}🔍 ESLint 信息:${colors.reset}`);
          console.log(
            `   检查成功: ${data.eslint.success ? colors.green + '是' + colors.reset : colors.red + '否' + colors.reset}`
          );
          console.log(`   错误数: ${data.eslint.errorCount || 0}`);
          console.log(`   警告数: ${data.eslint.warningCount || 0}`);
          if (data.eslint.files && data.eslint.files.length > 0) {
            console.log(`   有问题的文件数: ${data.eslint.files.length}`);
          }
          console.log('');
        }

        if (data.codeChanges && data.codeChanges.length > 0) {
          console.log(`${colors.blue}💻 代码变更:${colors.reset}`);
          console.log(`   变更文件数: ${data.codeChanges.length}`);
          data.codeChanges.forEach((change, index) => {
            console.log(`\n   ${index + 1}. ${change.filePath}`);
            const diffLines = change.diff.split('\n').slice(0, 10); // 只显示前10行
            diffLines.forEach((line) => {
              if (line.startsWith('+')) {
                console.log(`      ${colors.green}${line}${colors.reset}`);
              } else if (line.startsWith('-')) {
                console.log(`      ${colors.red}${line}${colors.reset}`);
              } else {
                console.log(`      ${line}`);
              }
            });
            if (change.diff.split('\n').length > 10) {
              console.log(`      ${colors.yellow}... (还有更多内容)${colors.reset}`);
            }
          });
          console.log('');
        }

        console.log(`${colors.cyan}${'═'.repeat(70)}${colors.reset}\n`);

        // 返回成功响应
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: true,
            message: '数据接收成功',
            timestamp: new Date().toISOString(),
          })
        );
      } catch (error) {
        console.error(`${colors.red}❌ 解析数据失败:${colors.reset}`, error.message);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: false,
            error: 'Invalid JSON',
          })
        );
      }
    });
  } else {
    // 其他请求返回 404
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        success: false,
        error: 'Not Found',
        message: 'Only POST /getCommit is supported',
      })
    );
  }
});

server.listen(PORT, () => {
  console.log(`\n${colors.green}${'═'.repeat(70)}${colors.reset}`);
  console.log(`${colors.green}🚀 Commit 上报测试服务器已启动${colors.reset}`);
  console.log(`${colors.green}${'═'.repeat(70)}${colors.reset}\n`);
  console.log(`${colors.cyan}📍 监听地址:${colors.reset} http://localhost:${PORT}/getCommit`);
  console.log(`${colors.cyan}💡 现在可以提交代码或运行:${colors.reset} npm run commit:report`);
  console.log(`${colors.yellow}⚠️  按 Ctrl+C 停止服务器${colors.reset}\n`);
});
