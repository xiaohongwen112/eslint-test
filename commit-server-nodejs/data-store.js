/**
 * 数据存储模块
 * 将接收到的 Commit 数据保存到本地 JSON 文件
 */

import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DATA_DIR = resolve(__dirname, 'data');
const DATA_FILE = resolve(DATA_DIR, 'commits.json');

// 确保数据目录存在
if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

/**
 * 加载所有 Commit 数据
 */
export function loadCommits() {
  if (!existsSync(DATA_FILE)) {
    return [];
  }
  try {
    const content = readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error('读取数据文件失败:', error);
    return [];
  }
}

/**
 * 保存 Commit 数据
 */
export function saveCommit(commitData) {
  try {
    const commits = loadCommits();
    commits.push({
      id: Date.now().toString(),
      ...commitData,
    });

    // 保持最近 1000 条记录
    const maxRecords = 1000;
    const sortedCommits = commits
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, maxRecords);

    writeFileSync(DATA_FILE, JSON.stringify(sortedCommits, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error('保存数据失败:', error);
    return false;
  }
}

/**
 * 获取统计数据
 */
export function getStatistics() {
  const commits = loadCommits();

  if (commits.length === 0) {
    return {
      totalCommits: 0,
      totalErrors: 0,
      totalWarnings: 0,
      authors: {},
      ignoreStats: {
        ignored: 0,
        notIgnored: 0,
      },
    };
  }

  // 统计提交人
  const authors = {};
  let totalErrors = 0;
  let totalWarnings = 0;
  let ignoredFiles = 0;
  let notIgnoredFiles = 0;

  commits.forEach((commit) => {
    // 统计提交人
    if (commit.git && commit.git.author) {
      const email = commit.git.author.email;
      if (!authors[email]) {
        authors[email] = {
          name: commit.git.author.name,
          email: email,
          commitCount: 0,
          totalErrors: 0,
          totalWarnings: 0,
        };
      }
      authors[email].commitCount++;
      if (commit.eslint) {
        authors[email].totalErrors += commit.eslint.errorCount || 0;
        authors[email].totalWarnings += commit.eslint.warningCount || 0;
      }
    }

    // 统计 ESLint
    if (commit.eslint) {
      totalErrors += commit.eslint.errorCount || 0;
      totalWarnings += commit.eslint.warningCount || 0;
    }

    // 统计忽略状态
    if (commit.ignoreStatus) {
      Object.values(commit.ignoreStatus).forEach((ignored) => {
        if (ignored) {
          ignoredFiles++;
        } else {
          notIgnoredFiles++;
        }
      });
    }
  });

  // 将 authors 对象转换为数组并排序
  const authorsArray = Object.values(authors).sort((a, b) => b.commitCount - a.commitCount);

  return {
    totalCommits: commits.length,
    totalErrors,
    totalWarnings,
    authors: authorsArray,
    ignoreStats: {
      ignored: ignoredFiles,
      notIgnored: notIgnoredFiles,
    },
  };
}

/**
 * 获取最近的提交记录
 */
export function getRecentCommits(limit = 50) {
  const commits = loadCommits();
  return commits.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, limit);
}

/**
 * 根据提交人邮箱筛选
 */
export function getCommitsByAuthor(email) {
  const commits = loadCommits();
  return commits
    .filter((commit) => commit.git && commit.git.author && commit.git.author.email === email)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}
