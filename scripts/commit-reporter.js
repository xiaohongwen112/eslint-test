#!/usr/bin/env node
/**
 * Commit 数据上报脚本
 * 在 commit 成功后，上报邮箱信息、是否被忽略、提交的代码等到服务器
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
  // 上报 API 地址（可通过环境变量 COMMIT_REPORT_API 配置，默认为相对路径）
  apiUrl: process.env.COMMIT_REPORT_API || 'http://localhost:3000/getCommit',
  // 是否启用上报（可通过环境变量 COMMIT_REPORT_ENABLED 配置，默认为 true）
  enabled: process.env.COMMIT_REPORT_ENABLED !== 'false',
  // 项目标识
  projectId: process.env.PROJECT_ID || 'project-checklist',
  // 超时时间（毫秒）
  timeout: 10000,
  // 是否包含代码内容（可通过环境变量 INCLUDE_CODE_CONTENT 配置，默认为 true）
  includeCodeContent: process.env.INCLUDE_CODE_CONTENT !== 'false',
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

    // 获取提交的代码变更内容
    const codeChanges = [];
    if (config.includeCodeContent) {
      try {
        const diff = execSync('git diff --cached', {
          encoding: 'utf-8',
          cwd: projectRoot,
        });
        changedFiles.forEach((file) => {
          if (file.match(/\.(ts|tsx|js|jsx)$/)) {
            try {
              // 获取文件的具体变更内容
              const fileDiff = execSync(`git diff --cached -- ${file}`, {
                encoding: 'utf-8',
                cwd: projectRoot,
              });
              if (fileDiff.trim()) {
                codeChanges.push({
                  filePath: file,
                  diff: fileDiff,
                });
              }
            } catch (error) {
              // 忽略单个文件的错误
            }
          }
        });
      } catch (error) {
        console.warn('⚠️  获取代码变更失败:', error.message);
      }
    }

    return {
      commitHash,
      commitMessage: commitMsg,
      author: {
        name: authorName,
        email: authorEmail, // 邮箱信息
      },
      commitDate,
      branch,
      changedFiles,
      fileCount: changedFiles.length,
      codeChanges: codeChanges.length > 0 ? codeChanges : undefined, // 提交的代码
    };
  } catch (error) {
    console.warn('⚠️  获取 Git 信息失败:', error.message);
    return null;
  }
}

/**
 * 检查文件是否被 ESLint 忽略
 */
function checkIfFileIgnored(filePath) {
  const ignorePatterns = [];

  // 读取 .eslintignore
  const eslintIgnorePath = resolve(projectRoot, '.eslintignore');
  if (existsSync(eslintIgnorePath)) {
    try {
      const content = readFileSync(eslintIgnorePath, 'utf-8');
      ignorePatterns.push(
        ...content
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line && !line.startsWith('#'))
      );
    } catch (error) {
      // 忽略读取错误
    }
  }

  // 从 ESLint 配置中读取 ignores
  try {
    const eslintConfigPath = resolve(projectRoot, 'eslint.config.js');
    if (existsSync(eslintConfigPath)) {
      const configContent = readFileSync(eslintConfigPath, 'utf-8');
      const ignoresMatch = configContent.match(/ignores:\s*\[(.*?)\]/s);
      if (ignoresMatch) {
        ignorePatterns.push(
          ...ignoresMatch[1]
            .split(',')
            .map((item) => item.trim().replace(/['"]/g, ''))
            .filter((item) => item)
        );
      }
    }
  } catch (error) {
    // 忽略解析错误
  }

  // 简单的模式匹配（实际项目中可能需要更复杂的 glob 匹配）
  const normalizedPath = filePath.replace(/\\/g, '/');
  for (const pattern of ignorePatterns) {
    const normalizedPattern = pattern.replace(/\\/g, '/');
    // 简单的匹配逻辑
    if (
      normalizedPath.includes(normalizedPattern) ||
      normalizedPath.match(new RegExp(normalizedPattern.replace(/\*/g, '.*')))
    ) {
      return true;
    }
  }

  return false;
}

/**
 * 获取文件的忽略状态
 */
function getFileIgnoreStatus(files) {
  const ignoreStatus = {};
  files.forEach((file) => {
    ignoreStatus[file] = checkIfFileIgnored(file);
  });
  return ignoreStatus;
}

/**
 * 运行 ESLint 检查（仅用于收集信息，不阻止提交）
 */
function getESLintResults(files) {
  try {
    const eslintCommand = `npx eslint --format=json --max-warnings 100 ${files.join(' ')}`;
    const result = execSync(eslintCommand, {
      encoding: 'utf-8',
      cwd: projectRoot,
      stdio: 'pipe',
    });

    const results = JSON.parse(result);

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
      success: errorCount === 0,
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
 * 上报数据到服务器
 */
function sendReport(data) {
  return new Promise((resolve, reject) => {
    if (!config.enabled) {
      console.log('ℹ️  Commit 上报已禁用（COMMIT_REPORT_ENABLED=false）');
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
          console.log('✅ Commit 数据上报成功');
          resolve({ success: true, statusCode: res.statusCode, data: responseData });
        } else {
          console.warn(`⚠️  Commit 数据上报失败: HTTP ${res.statusCode}`);
          reject(new Error(`HTTP ${res.statusCode}: ${responseData}`));
        }
      });
    });

    req.on('error', (error) => {
      console.warn('⚠️  Commit 数据上报失败:', error.message);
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
    console.log('📊 开始收集 Commit 上报数据...\n');

    // 收集数据
    const gitInfo = getGitCommitInfo();
    if (!gitInfo) {
      console.warn('⚠️  无法获取 Git 信息，跳过上报');
      process.exit(0);
      return;
    }

    // 检查文件是否被忽略
    const ignoreStatus = getFileIgnoreStatus(gitInfo.changedFiles);

    // 运行 ESLint 检查
    const eslintResults = getESLintResults(gitInfo.changedFiles);

    // 构建上报数据
    const reportData = {
      timestamp: new Date().toISOString(),
      projectId: config.projectId,
      git: {
        commitHash: gitInfo.commitHash,
        commitMessage: gitInfo.commitMessage,
        author: {
          name: gitInfo.author.name,
          email: gitInfo.author.email, // 邮箱信息
        },
        commitDate: gitInfo.commitDate,
        branch: gitInfo.branch,
        changedFiles: gitInfo.changedFiles,
        fileCount: gitInfo.fileCount,
      },
      ignoreStatus, // 是否被忽略
      eslint: eslintResults,
      codeChanges: gitInfo.codeChanges, // 提交的代码
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        cwd: projectRoot,
      },
    };

    // 显示收集到的信息摘要
    console.log('📋 数据收集完成:');
    console.log(`   👤 提交人: ${gitInfo.author.name} <${gitInfo.author.email}>`);
    console.log(`   📝 提交信息: ${gitInfo.commitMessage.split('\n')[0]}`);
    console.log(`   📁 变更文件数: ${gitInfo.fileCount}`);

    const ignoredFiles = Object.values(ignoreStatus).filter((v) => v).length;
    console.log(`   🚫 被忽略文件数: ${ignoredFiles}`);

    if (eslintResults.errorCount !== undefined) {
      console.log(`   ❌ ESLint 错误: ${eslintResults.errorCount || 0}`);
      console.log(`   ⚠️  ESLint 警告: ${eslintResults.warningCount || 0}`);
    }

    if (gitInfo.codeChanges) {
      console.log(`   💻 代码变更文件数: ${gitInfo.codeChanges.length}`);
    }
    console.log(`   🌐 上报地址: ${config.apiUrl}\n`);

    // 上报数据
    try {
      await sendReport(reportData);
    } catch (error) {
      // 上报失败不影响提交，只记录警告
      console.warn('⚠️  上报失败，但不影响提交:', error.message);

      // 可选：将数据保存到本地文件作为备份
      const fs = await import('fs');
      const reportFilePath = resolve(projectRoot, '.commit-reports', `${Date.now()}.json`);
      const reportDir = resolve(projectRoot, '.commit-reports');

      if (!existsSync(reportDir)) {
        fs.mkdirSync(reportDir, { recursive: true });
      }

      fs.writeFileSync(reportFilePath, JSON.stringify(reportData, null, 2));
      console.log(`💾 数据已保存到本地备份: ${reportFilePath}`);
    }
  } catch (error) {
    console.error('❌ Commit 上报脚本执行失败:', error.message);
    // 不抛出错误，避免影响 git commit
    process.exit(0);
  }
}

// 运行主函数
main();
