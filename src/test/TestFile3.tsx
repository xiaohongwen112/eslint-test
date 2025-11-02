import React, { useState, useEffect, useCallback } from 'react';
import { Button } from 'antd';

// 这个测试文件包含多种 ESLint 错误，用于验证 ESLint 规则

const TestFile3: React.FC = () => {
  // 错误1: 使用 any 类型
  const userData: any = { id: 1, name: 'Test' };

  // 错误2: 未使用的变量
  const unusedVar = 'this is unused';

  // 错误3: 未使用的导入
  // useCallback 导入了但未使用

  // 错误4: Prettier 格式错误 - 缺少分号
  const count = 0;
  const name = 'test';

  // 错误5: React Hooks 规则违规 - 在条件中使用 Hook
  const shouldUseHook = true;
  if (shouldUseHook) {
    const [state] = useState('');
  }

  // 错误6: 未使用的参数（没有使用 _ 前缀）
  const handleSubmit = (event: React.FormEvent, unusedParam: string) => {
    event.preventDefault();
    console.log('submitted');
  };

  // 错误7: console.log（虽然允许但会警告）
  console.log('Debug info:', userData);

  // 错误8: 格式问题 - 对象格式
  const config = { api: 'https://api.test.com', timeout: 5000 };

  // 错误9: 使用 var 而不是 const/let
  const oldStyle = 'var';

  // 错误10: 多余的空白和格式问题
  const spaced = 'too many spaces';

  return (
    <div>
      <h1>Test File 3 - ESLint Errors</h1>
      <Button onClick={(e) => handleSubmit(e, 'test')}>Submit</Button>
      <p>Count: {count}</p>
      <p>Name: {name}</p>
      <p>Config: {config.api}</p>
      <p>Old Style: {oldStyle}</p>
      <p>Spaced: {spaced}</p>
    </div>
  );
};

// 错误11: 未使用的导出
export const unusedExport = 'unused';

export default TestFile3;
