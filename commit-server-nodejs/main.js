#!/usr/bin/env node
/**
 * Commit 上报服务器 (Node.js 版本)
 * 接收并显示 Commit 上报数据
 *
 * 使用方法:
 *   node main.js
 *   或: npm start
 *
 * 环境变量:
 *   PORT - 端口号（默认: 3000）
 */

import http from 'http';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import * as dataStore from './data-store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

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

// 辅助函数：按行分割字符串
function splitLines(s) {
  if (!s) return [];
  return s.split('\n');
}

// 打印接收到的上报数据
function printReport(report) {
  console.log();
  console.log(`${colors.cyan}${'═'.repeat(69)}${colors.reset}`);
  console.log(`${colors.green}✅ 收到 Commit 上报数据${colors.reset}`);
  console.log(`${colors.cyan}${'═'.repeat(69)}${colors.reset}`);
  console.log();

  // 基本信息
  console.log(`${colors.blue}📊 基本信息:${colors.reset}`);
  console.log(`   时间戳: ${report.timestamp}`);
  console.log(`   项目ID: ${report.projectId}`);
  console.log();

  // Git 信息
  if (report.git) {
    console.log(`${colors.blue}👤 Git 信息:${colors.reset}`);
    console.log(`   提交哈希: ${report.git.commitHash}`);
    console.log(`   提交信息: ${report.git.commitMessage}`);
    console.log(
      `   提交人: ${report.git.author.name} <${colors.yellow}${report.git.author.email}${colors.reset}>`
    );
    console.log(`   分支: ${report.git.branch}`);
    console.log(`   变更文件数: ${report.git.fileCount}`);
    if (report.git.changedFiles && report.git.changedFiles.length > 0) {
      console.log(`   文件列表:`);
      report.git.changedFiles.forEach((file) => {
        console.log(`     - ${file}`);
      });
    }
    console.log();
  }

  // 忽略状态
  if (report.ignoreStatus && Object.keys(report.ignoreStatus).length > 0) {
    console.log(`${colors.blue}🚫 忽略状态:${colors.reset}`);
    const ignoredFiles = [];
    const notIgnoredFiles = [];

    for (const [file, ignored] of Object.entries(report.ignoreStatus)) {
      if (ignored) {
        ignoredFiles.push(file);
      } else {
        notIgnoredFiles.push(file);
      }
    }

    console.log(`   被忽略文件数: ${ignoredFiles.length}`);
    console.log(`   未忽略文件数: ${notIgnoredFiles.length}`);

    if (ignoredFiles.length > 0) {
      console.log(`   被忽略的文件:`);
      ignoredFiles.forEach((file) => {
        console.log(`     - ${colors.yellow}${file}${colors.reset} ✓ 被忽略`);
      });
    }

    if (notIgnoredFiles.length > 0) {
      console.log(`   未忽略的文件:`);
      notIgnoredFiles.forEach((file) => {
        console.log(`     - ${colors.green}${file}${colors.reset} ✗ 未忽略`);
      });
    }
    console.log();
  }

  // ESLint 信息
  if (report.eslint) {
    console.log(`${colors.blue}🔍 ESLint 信息:${colors.reset}`);
    if (report.eslint.success) {
      console.log(`   检查成功: ${colors.green}是${colors.reset}`);
    } else {
      console.log(`   检查成功: ${colors.red}否${colors.reset}`);
    }
    console.log(`   错误数: ${report.eslint.errorCount || 0}`);
    console.log(`   警告数: ${report.eslint.warningCount || 0}`);
    if (report.eslint.files && report.eslint.files.length > 0) {
      console.log(`   有问题的文件数: ${report.eslint.files.length}`);
    }
    console.log();
  }

  // 代码变更
  if (report.codeChanges && report.codeChanges.length > 0) {
    console.log(`${colors.blue}💻 代码变更:${colors.reset}`);
    console.log(`   变更文件数: ${report.codeChanges.length}`);
    report.codeChanges.forEach((change, index) => {
      console.log();
      console.log(`   ${index + 1}. ${change.filePath}`);
      // 简单显示 diff（实际项目中可以更详细地解析和显示）
      const lines = splitLines(change.diff);
      const maxLines = 10;
      const displayLines = lines.slice(0, maxLines);

      displayLines.forEach((line) => {
        if (line.length > 0 && line[0] === '+') {
          console.log(`      ${colors.green}${line}${colors.reset}`);
        } else if (line.length > 0 && line[0] === '-') {
          console.log(`      ${colors.red}${line}${colors.reset}`);
        } else {
          console.log(`      ${line}`);
        }
      });

      if (lines.length > maxLines) {
        console.log(`      ${colors.yellow}... (还有更多内容)${colors.reset}`);
      }
    });
    console.log();
  }

  // 环境信息
  if (report.environment) {
    console.log(`${colors.blue}🌍 环境信息:${colors.reset}`);
    console.log(`   Node 版本: ${report.environment.nodeVersion}`);
    console.log(`   平台: ${report.environment.platform}`);
    console.log(`   工作目录: ${report.environment.projectRoot || report.environment.cwd}`);
    console.log();
  }

  console.log(`${colors.cyan}${'═'.repeat(69)}${colors.reset}`);
  console.log();
}

// 处理 /getCommit 路由
function commitHandler(req, res) {
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        success: false,
        error: 'Method not allowed',
      })
    );
    return;
  }

  let body = '';

  req.on('data', (chunk) => {
    body += chunk.toString();
  });

  req.on('end', () => {
    try {
      const report = JSON.parse(body);

      // 保存数据到本地存储
      dataStore.saveCommit(report);

      // 显示接收到的数据
      printReport(report);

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
      console.error('解析 JSON 失败:', error);
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          success: false,
          error: 'Invalid JSON',
        })
      );
    }
  });

  req.on('error', (error) => {
    console.error('请求错误:', error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        success: false,
        error: 'Internal server error',
      })
    );
  });
}

// 处理 /health 路由
function healthHandler(req, res) {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      success: true,
      message: 'Server is running',
      timestamp: new Date().toISOString(),
    })
  );
}

// 处理 /api/commits 路由 - 获取提交列表
function commitsHandler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const limit = parseInt(url.searchParams.get('limit') || '50', 10);

  const commits = dataStore.getRecentCommits(limit);

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      success: true,
      data: commits,
      count: commits.length,
    })
  );
}

// 处理 /api/statistics 路由 - 获取统计数据
function statisticsHandler(req, res) {
  const stats = dataStore.getStatistics();

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      success: true,
      data: stats,
    })
  );
}

// 处理 /api/authors/:email 路由 - 根据提交人获取提交记录
function authorCommitsHandler(req, res) {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const email = decodeURIComponent(url.pathname.split('/api/authors/')[1] || '');

    if (!email) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: 'Missing email parameter' }));
      return;
    }

    const commits = dataStore.getCommitsByAuthor(email);

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        success: true,
        data: commits,
        count: commits.length,
        author: email,
      })
    );
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: error.message }));
  }
}

// 创建 HTTP 服务器
const server = http.createServer((req, res) => {
  // 设置 CORS 头部（如果需要）
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // 获取路径（去掉查询字符串）
  let pathname = req.url;
  const queryIndex = pathname.indexOf('?');
  if (queryIndex !== -1) {
    pathname = pathname.substring(0, queryIndex);
  }

  if (req.method === 'POST' && pathname === '/getCommit') {
    commitHandler(req, res);
  } else if (pathname === '/health') {
    healthHandler(req, res);
  } else if (pathname.startsWith('/api/commits')) {
    commitsHandler(req, res);
  } else if (pathname === '/api/statistics') {
    statisticsHandler(req, res);
  } else if (pathname.startsWith('/api/authors/')) {
    authorCommitsHandler(req, res);
  } else {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        success: false,
        error: 'Not Found',
        message:
          'API endpoints: POST /getCommit, GET /health, GET /api/commits, GET /api/statistics, GET /api/authors/:email',
      })
    );
  }
});

// 启动服务器
const port = process.env.PORT || 3100;

server.listen(port, () => {
  console.log();
  console.log(`${colors.cyan}${'═'.repeat(69)}${colors.reset}`);
  console.log(`${colors.green}🚀 Commit 上报服务器已启动${colors.reset}`);
  console.log(`${colors.cyan}${'═'.repeat(69)}${colors.reset}`);
  console.log();
  console.log(`${colors.cyan}📍 监听地址: http://localhost:${port}/getCommit${colors.reset}`);
  console.log(`${colors.cyan}💡 现在可以提交代码或运行: npm run commit:report${colors.reset}`);
  console.log(`${colors.yellow}⚠️  按 Ctrl+C 停止服务器${colors.reset}`);
  console.log();
});

// 处理错误
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`${colors.red}错误: 端口 ${port} 已被占用${colors.reset}`);
    console.error(`${colors.yellow}请使用其他端口或关闭占用该端口的程序${colors.reset}`);
  } else {
    console.error(`${colors.red}服务器错误:${colors.reset}`, error);
  }
  process.exit(1);
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log();
  console.log(`${colors.yellow}正在关闭服务器...${colors.reset}`);
  server.close(() => {
    console.log(`${colors.green}服务器已关闭${colors.reset}`);
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log();
  console.log(`${colors.yellow}正在关闭服务器...${colors.reset}`);
  server.close(() => {
    console.log(`${colors.green}服务器已关闭${colors.reset}`);
    process.exit(0);
  });
});
