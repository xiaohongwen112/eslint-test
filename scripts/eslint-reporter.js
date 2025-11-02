#!/usr/bin/env node
/**
 * ESLint 数据上报脚本
 * 收集提交人信息、ESLint 检查结果和忽略文件信息，并上报到服务器
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import https from 'https';
import http from 'http';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');

// 配置上报 API（可以通过环境变量配置）
const config = {
  // 上报 API 地址（可通过环境变量 ESLINT_REPORT_API 配置）
  apiUrl: process.env.ESLINT_REPORT_API || 'https://your-api-endpoint.com/api/eslint/report',
  // 是否启用上报（可通过环境变量 ESLINT_REPORT_ENABLED 配置，默认为 true）
  enabled: process.env.ESLINT_REPORT_ENABLED !== 'false',
  // 项目标识
  projectId: process.env.PROJECT_ID || 'project-checklist',
  // 超时时间（毫秒）
  timeout: 10000,
};

/**
 * 获取 Git 提交信息
 */
function getGitCommitInfo() {
  try {
    const commitHash = execSync('git rev-parse HEAD', {
      encoding: 'utf-8',
      cwd: projectRoot,
    }).trim();
    const commitMsg = execSync('git log -1 --pretty=%B', {
      encoding: 'utf-8',
      cwd: projectRoot,
    }).trim();
    const authorName = execSync('git log -1 --pretty=%an', {
      encoding: 'utf-8',
      cwd: projectRoot,
    }).trim();
    const authorEmail = execSync('git log -1 --pretty=%ae', {
      encoding: 'utf-8',
      cwd: projectRoot,
    }).trim();
    const commitDate = execSync('git log -1 --pretty=%ai', {
      encoding: 'utf-8',
      cwd: projectRoot,
    }).trim();
    const branch = execSync('git rev-parse --abbrev-ref HEAD', {
      encoding: 'utf-8',
      cwd: projectRoot,
    }).trim();

    // 获取本次提交的文件列表
    const changedFiles = execSync('git diff --cached --name-only', {
      encoding: 'utf-8',
      cwd: projectRoot,
    })
      .trim()
      .split('\n')
      .filter((f) => f.trim());

    return {
      commitHash,
      commitMessage: commitMsg,
      author: {
        name: authorName,
        email: authorEmail,
      },
      commitDate,
      branch,
      changedFiles,
      fileCount: changedFiles.length,
    };
  } catch (error) {
    console.warn('⚠️  获取 Git 信息失败:', error.message);
    return null;
  }
}

/**
 * 运行 ESLint 并收集结果
 */
function getESLintResults() {
  try {
    const eslintCommand = 'npx eslint . --ext ts,tsx --format=json --max-warnings 100';
    const result = execSync(eslintCommand, {
      encoding: 'utf-8',
      cwd: projectRoot,
      stdio: 'pipe',
    });

    const results = JSON.parse(result);

    // 统计信息
    let errorCount = 0;
    let warningCount = 0;
    const fileResults = [];

    results.forEach((file) => {
      if (file.messages && file.messages.length > 0) {
        const fileErrors = file.messages.filter((m) => m.severity === 2).length;
        const fileWarnings = file.messages.filter((m) => m.severity === 1).length;

        errorCount += fileErrors;
        warningCount += fileWarnings;

        fileResults.push({
          filePath: file.filePath.replace(projectRoot, '').replace(/^[\\/]/, ''),
          errorCount: fileErrors,
          warningCount: fileWarnings,
          messages: file.messages.map((m) => ({
            line: m.line,
            column: m.column,
            ruleId: m.ruleId,
            message: m.message,
            severity: m.severity === 2 ? 'error' : 'warning',
          })),
        });
      }
    });

    return {
      success: true,
      totalFiles: results.length,
      filesWithIssues: fileResults.length,
      errorCount,
      warningCount,
      files: fileResults,
    };
  } catch (error) {
    // ESLint 返回非零退出码表示有错误，但我们可以解析 JSON 输出
    try {
      const result = error.stdout || '';
      if (result.trim()) {
        const results = JSON.parse(result);
        let errorCount = 0;
        let warningCount = 0;

        results.forEach((file) => {
          if (file.messages) {
            errorCount += file.messages.filter((m) => m.severity === 2).length;
            warningCount += file.messages.filter((m) => m.severity === 1).length;
          }
        });

        return {
          success: false,
          errorCount,
          warningCount,
          hasErrors: errorCount > 0,
        };
      }
    } catch (parseError) {
      console.warn('⚠️  解析 ESLint 结果失败:', parseError.message);
    }

    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * 获取忽略文件信息
 */
function getIgnoreFilesInfo() {
  const ignoreFiles = {};

  // ESLint 忽略文件
  const eslintIgnorePath = resolve(projectRoot, '.eslintignore');
  if (existsSync(eslintIgnorePath)) {
    try {
      ignoreFiles.eslintIgnore = readFileSync(eslintIgnorePath, 'utf-8')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'));
    } catch (error) {
      ignoreFiles.eslintIgnoreError = error.message;
    }
  }

  // Git 忽略文件
  const gitIgnorePath = resolve(projectRoot, '.gitignore');
  if (existsSync(gitIgnorePath)) {
    try {
      ignoreFiles.gitIgnore = readFileSync(gitIgnorePath, 'utf-8')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'));
    } catch (error) {
      ignoreFiles.gitIgnoreError = error.message;
    }
  }

  // ESLint 配置中的忽略规则
  try {
    const eslintConfigPath = resolve(projectRoot, 'eslint.config.js');
    if (existsSync(eslintConfigPath)) {
      const configContent = readFileSync(eslintConfigPath, 'utf-8');
      // 简单的正则提取 ignores 配置（实际项目中可能需要更复杂的解析）
      const ignoresMatch = configContent.match(/ignores:\s*\[(.*?)\]/s);
      if (ignoresMatch) {
        ignoreFiles.eslintConfigIgnores = ignoresMatch[1]
          .split(',')
          .map((item) => item.trim().replace(/['"]/g, ''))
          .filter((item) => item);
      }
    }
  } catch (error) {
    ignoreFiles.eslintConfigError = error.message;
  }

  return ignoreFiles;
}

/**
 * 上报数据到服务器
 */
function sendReport(data) {
  return new Promise((resolve, reject) => {
    if (!config.enabled) {
      console.log('ℹ️  ESLint 上报已禁用（ESLINT_REPORT_ENABLED=false）');
      resolve({ skipped: true });
      return;
    }

    const payload = JSON.stringify(data);
    const url = new URL(config.apiUrl);
    const isHttps = url.protocol === 'https:';
    const client = isHttps ? https : http;

    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
      timeout: config.timeout,
    };

    const req = client.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          console.log('✅ ESLint 数据上报成功');
          resolve({ success: true, statusCode: res.statusCode, data: responseData });
        } else {
          console.warn(`⚠️  ESLint 数据上报失败: HTTP ${res.statusCode}`);
          reject(new Error(`HTTP ${res.statusCode}: ${responseData}`));
        }
      });
    });

    req.on('error', (error) => {
      console.warn('⚠️  ESLint 数据上报失败:', error.message);
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.write(payload);
    req.end();
  });
}

/**
 * 主函数
 */
async function main() {
  try {
    console.log('📊 开始收集 ESLint 上报数据...\n');

    // 收集数据
    const gitInfo = getGitCommitInfo();
    const eslintResults = getESLintResults();
    const ignoreFiles = getIgnoreFilesInfo();

    // 构建上报数据
    const reportData = {
      timestamp: new Date().toISOString(),
      projectId: config.projectId,
      git: gitInfo,
      eslint: eslintResults,
      ignoreFiles,
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        cwd: projectRoot,
      },
    };

    // 显示收集到的信息摘要
    console.log('📋 数据收集完成:');
    if (gitInfo) {
      console.log(`   👤 提交人: ${gitInfo.author.name} <${gitInfo.author.email}>`);
      console.log(`   📝 提交信息: ${gitInfo.commitMessage.split('\n')[0]}`);
      console.log(`   📁 变更文件数: ${gitInfo.fileCount}`);
    }
    if (eslintResults.success !== undefined) {
      console.log(`   ❌ ESLint 错误: ${eslintResults.errorCount || 0}`);
      console.log(`   ⚠️  ESLint 警告: ${eslintResults.warningCount || 0}`);
    }
    console.log(`   📂 忽略文件配置: ${Object.keys(ignoreFiles).length} 项\n`);

    // 上报数据
    try {
      await sendReport(reportData);
    } catch (error) {
      // 上报失败不影响提交，只记录警告
      console.warn('⚠️  上报失败，但不影响提交:', error.message);

      // 可选：将数据保存到本地文件作为备份
      const fs = await import('fs');
      const reportFilePath = resolve(projectRoot, '.eslint-reports', `${Date.now()}.json`);
      const reportDir = resolve(projectRoot, '.eslint-reports');

      if (!existsSync(reportDir)) {
        fs.mkdirSync(reportDir, { recursive: true });
      }

      fs.writeFileSync(reportFilePath, JSON.stringify(reportData, null, 2));
      console.log(`💾 数据已保存到本地备份: ${reportFilePath}`);
    }
  } catch (error) {
    console.error('❌ ESLint 上报脚本执行失败:', error.message);
    // 不抛出错误，避免影响 git commit
    process.exit(0);
  }
}

// 运行主函数
main();
