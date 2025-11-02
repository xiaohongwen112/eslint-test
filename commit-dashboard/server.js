#!/usr/bin/env node
/**
 * 简单的静态文件服务器
 * 用于运行 Commit Dashboard
 */

import http from 'http';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve, extname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PORT = process.env.PORT || 8080;

// MIME 类型映射
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  // 设置 CORS 头部
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  let filePath = resolve(__dirname, req.url === '/' ? 'index.html' : req.url);

  // 安全检查：确保文件在项目目录内
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  // 如果请求的是目录，尝试加载 index.html
  if (!extname(filePath) && existsSync(filePath) && !filePath.endsWith('/')) {
    filePath = resolve(filePath, 'index.html');
  }

  if (!existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('File not found');
    return;
  }

  try {
    const content = readFileSync(filePath);
    const ext = extname(filePath);
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal Server Error');
  }
});

server.listen(PORT, () => {
  console.log('\n' + '═'.repeat(60));
  console.log('🚀 Commit Dashboard 服务器已启动');
  console.log('═'.repeat(60));
  console.log(`📍 访问地址: http://localhost:${PORT}`);
  console.log(`💡 API 服务器: http://localhost:3100`);
  console.log(`⚠️  按 Ctrl+C 停止服务器\n`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`\n❌ 端口 ${PORT} 已被占用`);
    console.error(`💡 请使用其他端口: PORT=8081 node server.js\n`);
  } else {
    console.error('服务器错误:', error);
  }
  process.exit(1);
});
