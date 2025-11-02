/**
 * 自定义 ESLint 格式化器
 * 提供美化的错误输出，包含图标和分割线
 */

module.exports = function (results) {
  let output = '';
  let errorCount = 0;
  let warningCount = 0;
  const errorFiles = [];
  const warningFiles = [];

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
  const doubleSeparator = '═'.repeat(70);
  const boxTop = '╔' + '═'.repeat(68) + '╗';
  const boxBottom = '╚' + '═'.repeat(68) + '╝';
  const boxSide = '║';

  // 添加标题区域（如果有错误）
  let hasAnyErrors = false;
  results.forEach((result) => {
    if (result.messages && result.messages.length > 0) {
      hasAnyErrors = true;
    }
  });

  if (hasAnyErrors) {
    output += `\n${colors.red}${boxTop}${colors.reset}\n`;
    output += `${colors.red}${boxSide}${colors.reset} ${colors.bright}${colors.red}🔍 ESLint 检查结果${colors.reset} ${' '.repeat(45)} ${colors.red}${boxSide}${colors.reset}\n`;
    output += `${colors.red}${boxBottom}${colors.reset}\n\n`;
  }

  results.forEach((result) => {
    if (!result.messages || result.messages.length === 0) {
      return;
    }

    const filePath = result.filePath.replace(process.cwd(), '').replace(/^[\\/]/, '');
    const messages = result.messages;
    let hasErrors = false;
    let hasWarnings = false;
    let fileErrorCount = 0;
    let fileWarningCount = 0;

    messages.forEach((message) => {
      if (message.severity === 2) {
        errorCount++;
        fileErrorCount++;
        hasErrors = true;
        if (!errorFiles.includes(filePath)) {
          errorFiles.push(filePath);
        }
      } else {
        warningCount++;
        fileWarningCount++;
        hasWarnings = true;
        if (!warningFiles.includes(filePath)) {
          warningFiles.push(filePath);
        }
      }
    });

    if (hasErrors || hasWarnings) {
      // 文件标题 - 使用框线
      output += `\n${colors.cyan}╔${'═'.repeat(68)}╗${colors.reset}\n`;
      const fileTitle = `📄 ${filePath}`;
      const fileStats = hasErrors
        ? `${colors.red}❌ ${fileErrorCount}${colors.reset} ${colors.yellow}⚠️ ${fileWarningCount}${colors.reset}`
        : `${colors.yellow}⚠️ ${fileWarningCount}${colors.reset}`;
      const titleLength = fileTitle.length + fileStats.length + 6;
      const padding = Math.max(0, 66 - titleLength);
      output += `${colors.cyan}║${colors.reset} ${colors.bright}${colors.cyan}${fileTitle}${colors.reset} ${' '.repeat(padding)}${fileStats} ${colors.cyan}║${colors.reset}\n`;
      output += `${colors.cyan}╚${'═'.repeat(68)}╝${colors.reset}\n\n`;

      messages.forEach((message, index) => {
        const isError = message.severity === 2;
        const icon = isError ? '❌' : '⚠️';
        const badgeIcon = isError ? '🔴' : '🟡';
        const color = isError ? colors.red : colors.yellow;
        const type = isError ? 'ERROR' : 'WARNING';

        // 错误/警告卡片开始
        output += `${color}┌${'─'.repeat(66)}┐${colors.reset}\n`;

        // 错误/警告标题行
        const title = `${badgeIcon} ${icon} [${type}]`;
        const location = `📍 Line ${message.line}:${message.column}`;
        const titlePadding = 66 - title.length - location.length - 4;
        output += `${color}│${colors.reset} ${colors.bright}${title}${colors.reset} ${' '.repeat(Math.max(0, titlePadding))} ${colors.gray}${location}${colors.reset} ${color}│${colors.reset}\n`;

        // 分隔线
        output += `${color}├${'─'.repeat(66)}┤${colors.reset}\n`;

        // 错误消息
        output += `${color}│${colors.reset} ${colors.bright}💬 消息:${colors.reset}\n`;
        output += `${color}│${colors.reset}    ${message.message}\n`;

        // 规则信息
        if (message.ruleId) {
          output += `${color}│${colors.reset} ${colors.gray}${thinSeparator}${colors.reset}\n`;
          output += `${color}│${colors.reset} ${colors.gray}📋 规则: ${message.ruleId}${colors.reset}\n`;
        }

        // 显示代码片段（如果有）
        if (message.source && message.source.trim()) {
          const lines = message.source.split('\n');
          const errorLine = lines[message.line - 1] || '';
          const pointer = ' '.repeat(message.column - 1) + '^';

          output += `${color}│${colors.reset} ${colors.gray}${thinSeparator}${colors.reset}\n`;
          output += `${color}│${colors.reset} ${colors.cyan}📝 代码片段:${colors.reset}\n`;
          output += `${color}│${colors.reset} ${colors.gray}   ${String(message.line).padStart(3, ' ')} │${colors.reset} ${errorLine || '(无代码)'}\n`;
          if (message.column > 0) {
            output += `${color}│${colors.reset} ${colors.gray}   ${' '.repeat(3)} │${colors.reset} ${colors.red}${' '.repeat(message.column + 1)}${'^'.repeat(Math.max(1, message.endColumn - message.column || 1))}${colors.reset}\n`;
          }
        }

        // 错误/警告卡片结束
        output += `${color}└${'─'.repeat(66)}┘${colors.reset}\n`;

        // 如果不是最后一个，添加间隔
        if (index < messages.length - 1) {
          output += `\n`;
        }
      });

      output += `\n`;
    }
  });

  // 总结信息
  if (errorCount > 0 || warningCount > 0) {
    output += `\n${colors.cyan}╔${'═'.repeat(68)}╗${colors.reset}\n`;
    output += `${colors.cyan}║${colors.reset} ${colors.bright}${colors.cyan}📊 检查摘要${colors.reset} ${' '.repeat(54)} ${colors.cyan}║${colors.reset}\n`;
    output += `${colors.cyan}╠${'═'.repeat(68)}╣${colors.reset}\n`;

    if (errorCount > 0) {
      output += `${colors.cyan}║${colors.reset} ${colors.red}🔴 ❌ 错误: ${colors.bright}${errorCount}${colors.reset} ${colors.red}个${colors.reset} ${' '.repeat(47)} ${colors.cyan}║${colors.reset}\n`;
      output += `${colors.cyan}║${colors.reset} ${colors.yellow}🟡 ⚠️  警告: ${colors.bright}${warningCount}${colors.reset} ${colors.yellow}个${colors.reset} ${' '.repeat(47)} ${colors.cyan}║${colors.reset}\n`;
      output += `${colors.cyan}║${colors.reset} ${colors.gray}📁 出错文件: ${errorFiles.length + warningFiles.length} 个${colors.reset} ${' '.repeat(48)} ${colors.cyan}║${colors.reset}\n`;
    } else {
      output += `${colors.cyan}║${colors.reset} ${colors.green}✅ 无错误${colors.reset} ${' '.repeat(55)} ${colors.cyan}║${colors.reset}\n`;
      output += `${colors.cyan}║${colors.reset} ${colors.yellow}🟡 ⚠️  警告: ${colors.bright}${warningCount}${colors.reset} ${colors.yellow}个${colors.reset} ${' '.repeat(47)} ${colors.cyan}║${colors.reset}\n`;
      output += `${colors.cyan}║${colors.reset} ${colors.gray}📁 警告文件: ${warningFiles.length} 个${colors.reset} ${' '.repeat(49)} ${colors.cyan}║${colors.reset}\n`;
    }

    output += `${colors.cyan}╚${'═'.repeat(68)}╝${colors.reset}\n\n`;

    // 修复提示 - 使用框线
    output += `${colors.blue}╔${'═'.repeat(68)}╗${colors.reset}\n`;
    output += `${colors.blue}║${colors.reset} ${colors.bright}${colors.blue}💡 快速修复${colors.reset} ${' '.repeat(54)} ${colors.blue}║${colors.reset}\n`;
    output += `${colors.blue}╠${'═'.repeat(68)}╣${colors.reset}\n`;
    output += `${colors.blue}║${colors.reset}   ${colors.yellow}📝${colors.reset} npm run lint:fix     ${colors.gray}→${colors.reset} 自动修复可修复的问题 ${' '.repeat(26)} ${colors.blue}║${colors.reset}\n`;
    output += `${colors.blue}║${colors.reset}   ${colors.yellow}🎨${colors.reset} npm run format      ${colors.gray}→${colors.reset} 格式化代码 ${' '.repeat(37)} ${colors.blue}║${colors.reset}\n`;
    output += `${colors.blue}║${colors.reset}   ${colors.yellow}📖${colors.reset} npm run lint:verbose ${colors.gray}→${colors.reset} 查看详细错误信息 ${' '.repeat(30)} ${colors.blue}║${colors.reset}\n`;
    output += `${colors.blue}╚${'═'.repeat(68)}╝${colors.reset}\n\n`;
  } else {
    output += `\n${colors.green}╔${'═'.repeat(68)}╗${colors.reset}\n`;
    output += `${colors.green}║${colors.reset} ${colors.bright}${colors.green}✅ ESLint 检查通过！代码质量良好。${colors.reset} ${' '.repeat(23)} ${colors.green}║${colors.reset}\n`;
    output += `${colors.green}╚${'═'.repeat(68)}╝${colors.reset}\n\n`;
  }

  return output;
};
