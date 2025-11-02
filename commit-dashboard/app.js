/**
 * Commit 数据展示面板
 * 从服务器获取并展示提交统计数据
 */

const API_BASE_URL = 'http://localhost:3100';

// 状态管理
let allCommits = [];
let statistics = null;

/**
 * 初始化应用
 */
async function init() {
  await loadData();
  setupEventListeners();
}

/**
 * 测试服务器连接
 */
async function testConnection() {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    if (!response.ok) {
      throw new Error(`服务器响应错误: ${response.status}`);
    }
    return true;
  } catch (error) {
    console.error('连接测试失败:', error);
    return false;
  }
}

/**
 * 加载数据
 */
async function loadData() {
  showLoading(true);
  try {
    // 先测试连接
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error(
        `无法连接到服务器 ${API_BASE_URL}\n\n` +
          `请确保：\n` +
          `1. 服务器正在运行（在 commit-server-nodejs 目录下运行: node main.js）\n` +
          `2. 服务器运行在正确的端口（默认 3100）\n` +
          `3. 没有防火墙阻止连接`
      );
    }

    // 并行加载统计数据和提交列表
    const [statsRes, commitsRes] = await Promise.all([
      fetch(`${API_BASE_URL}/api/statistics`).catch((err) => {
        throw new Error(`获取统计数据失败: ${err.message}`);
      }),
      fetch(`${API_BASE_URL}/api/commits?limit=100`).catch((err) => {
        throw new Error(`获取提交列表失败: ${err.message}`);
      }),
    ]);

    if (!statsRes.ok) {
      throw new Error(`获取统计数据失败: HTTP ${statsRes.status} ${statsRes.statusText}`);
    }
    if (!commitsRes.ok) {
      throw new Error(`获取提交列表失败: HTTP ${commitsRes.status} ${commitsRes.statusText}`);
    }

    const statsData = await statsRes.json().catch((err) => {
      throw new Error(`解析统计数据失败: ${err.message}`);
    });
    const commitsData = await commitsRes.json().catch((err) => {
      throw new Error(`解析提交列表失败: ${err.message}`);
    });

    if (!statsData.success) {
      throw new Error(statsData.error || '获取统计数据失败');
    }
    if (!commitsData.success) {
      throw new Error(commitsData.error || '获取提交列表失败');
    }

    statistics = statsData.data;
    allCommits = commitsData.data || [];

    renderStatistics();
    renderAuthors();
    renderCommits(allCommits);
  } catch (error) {
    console.error('加载数据失败:', error);
    showError(error.message || '无法连接到服务器，请确保服务器正在运行');
  } finally {
    showLoading(false);
  }
}

/**
 * 设置事件监听
 */
function setupEventListeners() {
  const searchInput = document.getElementById('searchInput');
  const authorFilter = document.getElementById('authorFilter');

  searchInput.addEventListener('input', handleSearch);
  authorFilter.addEventListener('change', handleFilter);
}

/**
 * 处理搜索
 */
function handleSearch(e) {
  const query = e.target.value.toLowerCase();
  filterAndRender(query, document.getElementById('authorFilter').value);
}

/**
 * 处理筛选
 */
function handleFilter(e) {
  const authorEmail = e.target.value;
  filterAndRender(document.getElementById('searchInput').value, authorEmail);
}

/**
 * 筛选并渲染
 */
function filterAndRender(searchQuery, authorEmail) {
  let filtered = [...allCommits];

  // 按提交人筛选
  if (authorEmail) {
    filtered = filtered.filter(
      (commit) => commit.git && commit.git.author && commit.git.author.email === authorEmail
    );
  }

  // 按搜索关键词筛选
  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    filtered = filtered.filter((commit) => {
      const message = (commit.git?.commitMessage || '').toLowerCase();
      const authorName = (commit.git?.author?.name || '').toLowerCase();
      const authorEmail = (commit.git?.author?.email || '').toLowerCase();
      return message.includes(query) || authorName.includes(query) || authorEmail.includes(query);
    });
  }

  renderCommits(filtered);
}

/**
 * 渲染统计数据
 */
function renderStatistics() {
  if (!statistics) return;

  document.getElementById('totalCommits').textContent = statistics.totalCommits || 0;
  document.getElementById('totalErrors').textContent = statistics.totalErrors || 0;
  document.getElementById('totalWarnings').textContent = statistics.totalWarnings || 0;
  document.getElementById('ignoredFiles').textContent = statistics.ignoreStats?.ignored || 0;
}

/**
 * 渲染提交人列表
 */
function renderAuthors() {
  const authorsList = document.getElementById('authorsList');
  const authorFilter = document.getElementById('authorFilter');

  if (!statistics || !statistics.authors || statistics.authors.length === 0) {
    authorsList.innerHTML = '<div class="empty-state">暂无提交人数据</div>';
    return;
  }

  // 渲染提交人列表
  authorsList.innerHTML = statistics.authors
    .map(
      (author) => `
    <div class="author-item">
      <div class="author-info">
        <div class="author-name">${escapeHtml(author.name)}</div>
        <div class="author-email">${escapeHtml(author.email)}</div>
      </div>
      <div class="author-stats">
        <div class="author-stat">
          <div class="author-stat-value stat-commits">${author.commitCount}</div>
          <div class="author-stat-label">提交数</div>
        </div>
        <div class="author-stat">
          <div class="author-stat-value stat-errors">${author.totalErrors}</div>
          <div class="author-stat-label">错误</div>
        </div>
        <div class="author-stat">
          <div class="author-stat-value stat-warnings">${author.totalWarnings}</div>
          <div class="author-stat-label">警告</div>
        </div>
      </div>
    </div>
  `
    )
    .join('');

  // 更新筛选下拉框
  authorFilter.innerHTML =
    '<option value="">全部提交人</option>' +
    statistics.authors
      .map(
        (author) =>
          `<option value="${escapeHtml(author.email)}">${escapeHtml(author.name)} (${author.commitCount})</option>`
      )
      .join('');
}

/**
 * 渲染提交列表
 */
function renderCommits(commits) {
  const commitsList = document.getElementById('commitsList');

  if (!commits || commits.length === 0) {
    commitsList.innerHTML =
      '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">暂无提交记录</div></div>';
    return;
  }

  commitsList.innerHTML = commits
    .map((commit) => {
      const git = commit.git || {};
      const author = git.author || {};
      const eslint = commit.eslint || {};
      const ignoreStatus = commit.ignoreStatus || {};

      // 统计忽略文件
      const ignoredFiles = Object.entries(ignoreStatus)
        .filter(([, ignored]) => ignored)
        .map(([file]) => file);
      const notIgnoredFiles = Object.entries(ignoreStatus)
        .filter(([, ignored]) => !ignored)
        .map(([file]) => file);
      const allFiles = [...ignoredFiles, ...notIgnoredFiles];

      // ESLint 状态
      const hasErrors = eslint.errorCount > 0;
      const hasWarnings = eslint.warningCount > 0;
      const eslintPassed = eslint.success && !hasErrors;

      return `
    <div class="commit-item">
      <div class="commit-header">
        <div class="commit-message">${escapeHtml(git.commitMessage?.split('\n')[0] || '无提交信息')}</div>
        <div class="commit-meta">
          <div class="commit-author">${escapeHtml(author.name || 'Unknown')}</div>
          <div class="commit-date">${formatDate(commit.timestamp)}</div>
        </div>
      </div>
      <div class="commit-info">
        <div class="info-item">
          <span class="info-label">分支:</span>
          <span class="info-value">${escapeHtml(git.branch || 'N/A')}</span>
        </div>
        <div class="info-item">
          <span class="info-label">变更文件:</span>
          <span class="info-value">${git.fileCount || 0}</span>
        </div>
        <div class="info-item">
          <span class="info-label">ESLint 状态:</span>
          <span class="eslint-status">
            ${
              eslintPassed
                ? '<span class="info-badge badge-success">✓ 通过</span>'
                : hasErrors
                  ? '<span class="info-badge badge-error">✗ 失败</span>'
                  : '<span class="info-badge badge-warning">⚠ 警告</span>'
            }
          </span>
        </div>
        <div class="info-item">
          <span class="info-label">错误/警告:</span>
          <span class="info-value">
            ${eslint.errorCount || 0} / ${eslint.warningCount || 0}
          </span>
        </div>
      </div>
      ${
        ignoredFiles.length > 0
          ? `
        <div class="info-item">
          <span class="info-label">忽略 ESLint:</span>
          <span class="eslint-ignored">${ignoredFiles.length} 个文件被忽略</span>
        </div>
      `
          : ''
      }
      ${
        allFiles.length > 0
          ? `
        <div class="files-list">
          ${allFiles
            .map(
              (file) => `
            <div class="file-item ${ignoredFiles.includes(file) ? 'ignored' : ''}">
              ${ignoredFiles.includes(file) ? '🚫' : '✓'} ${escapeHtml(file)}
            </div>
          `
            )
            .join('')}
        </div>
      `
          : ''
      }
    </div>
  `;
    })
    .join('');
}

/**
 * 显示加载状态
 */
function showLoading(show) {
  const loading = document.getElementById('loading');
  loading.style.display = show ? 'block' : 'none';
}

/**
 * 显示错误信息
 */
function showError(message) {
  const commitsList = document.getElementById('commitsList');
  const formattedMessage = escapeHtml(message).replace(/\n/g, '<br>');
  commitsList.innerHTML = `
    <div class="empty-state">
      <div class="empty-state-icon">⚠️</div>
      <div class="empty-state-text" style="text-align: left; white-space: pre-line;">${formattedMessage}</div>
      <div style="margin-top: 20px; display: flex; gap: 12px; justify-content: center;">
        <button onclick="location.reload()" style="padding: 10px 20px; background: #667eea; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px;">
          🔄 重新加载
        </button>
        <button onclick="testConnectionAndShow()" style="padding: 10px 20px; background: #10b981; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px;">
          🔍 测试连接
        </button>
      </div>
    </div>
  `;
}

/**
 * 测试连接并显示结果
 */
async function testConnectionAndShow() {
  const commitsList = document.getElementById('commitsList');
  commitsList.innerHTML = `
    <div class="empty-state">
      <div class="empty-state-icon">🔄</div>
      <div class="empty-state-text">正在测试连接...</div>
    </div>
  `;

  const isConnected = await testConnection();
  if (isConnected) {
    commitsList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">✅</div>
        <div class="empty-state-text">连接成功！正在加载数据...</div>
      </div>
    `;
    setTimeout(() => {
      loadData();
    }, 500);
  } else {
    showError(
      `无法连接到服务器 ${API_BASE_URL}\n\n` +
        `请确保：\n` +
        `1. 服务器正在运行（在 commit-server-nodejs 目录下运行: node main.js）\n` +
        `2. 服务器运行在正确的端口（默认 3100）\n` +
        `3. 没有防火墙阻止连接\n\n` +
        `检查命令：\n` +
        `Windows: netstat -ano | findstr :3100\n` +
        `或访问: ${API_BASE_URL}/health`
    );
  }
}

/**
 * 格式化日期
 */
function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * HTML 转义
 */
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 导出函数供 HTML 调用
window.testConnectionAndShow = testConnectionAndShow;

// 初始化应用
init();

// 每 30 秒自动刷新数据
setInterval(() => {
  loadData();
}, 30000);
