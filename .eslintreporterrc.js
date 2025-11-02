/**
 * ESLint 上报配置
 * 可以通过环境变量或此文件配置上报行为
 */

module.exports = {
  // 上报 API 地址
  apiUrl: process.env.ESLINT_REPORT_API || 'https://your-api-endpoint.com/api/eslint/report',

  // 是否启用上报
  enabled: process.env.ESLINT_REPORT_ENABLED !== 'false',

  // 项目标识
  projectId: process.env.PROJECT_ID || 'project-checklist',

  // 上报超时时间（毫秒）
  timeout: 10000,

  // 是否在失败时保存到本地
  saveLocalOnFailure: true,

  // 本地保存目录
  localReportDir: '.eslint-reports',
};
